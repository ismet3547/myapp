import { sessionDb } from "@/lib/supabase/clients";
import { apiError } from "@/lib/request-security";
import { dataOrThrow, optionalData } from "@/lib/data";
import { appOrigin } from "@/lib/server-config";
import type { Database } from "@/lib/database.types";

const tables = ["profile_settings","profile_contacts","social_links","posts","media","post_media","services","service_media","products","product_media","inquiries","bookings","inquiry_notes","analytics_events","entitlements"] as const satisfies readonly (keyof Database["public"]["Tables"])[];

export async function GET() {
  const db = await sessionDb();
  const {data:{user},error} = await db.auth.getUser();
  if (error || !user) return apiError("Sign in to export your data.",401);
  try {
    const profile = optionalData(await db.from("profiles").select("*").eq("owner_id",user.id).maybeSingle());
    if (!profile) return apiError("Profile unavailable.",404);
    const initial = JSON.stringify({account:{id:user.id,email:user.email,created_at:user.created_at},profile});
    const profileId = profile.id;

    async function* records() {
      yield initial.slice(0,-1);
      for (const table of tables) {
        yield ',\n' + JSON.stringify(table) + ':[';
        let separator = "";
        for (let offset=0;;offset+=400) {
          const page = dataOrThrow(await db.from(table).select("*").eq("profile_id",profileId).order("created_at").range(offset,offset+399));
          for (const row of page) {
            let exported: unknown = row;
            if (table === "media") {
              if (!("width" in row) || row.status !== "ready") continue;
              exported = {id:row.id,width:row.width,height:row.height,download:appOrigin()+"/api/uploads/"+row.id+"/preview?download=1"};
            }
            yield separator + JSON.stringify(exported);
            separator = ",";
          }
          if (page.length < 400) break;
        }
        yield "]";
      }
      yield "\n}";
    }

    const iterator = records();
    const enc = new TextEncoder();
    const stream = new ReadableStream<Uint8Array>({
      async pull(controller) {
        try {
          const next = await iterator.next();
          if (next.done) controller.close();
          else controller.enqueue(enc.encode(next.value));
        } catch {
          console.error("Account export failed");
          controller.error(new Error("Account export was interrupted."));
        }
      },
      async cancel() { await iterator.return(undefined); },
    });
    return new Response(stream,{headers:{
      "Content-Type":"application/json","Content-Disposition":"attachment; filename=myapp-account.json",
      "Cache-Control":"private, no-store","X-Robots-Tag":"noindex",
    }});
  } catch { return apiError("Your data export could not be prepared. Try again.",503); }
}
