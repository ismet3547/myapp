import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { randomUUID } from "node:crypto";
import { z } from "zod";
import { uuid } from "@/lib/domain";
import { apiError, digest, rateAllowed, readJson, sameOrigin } from "@/lib/request-security";
import { appOrigin } from "@/lib/server-config";
import { privilegedDb, sessionDb } from "@/lib/supabase/clients";

const event = z.object({
  profile: uuid, target: uuid, kind: z.enum(["profile","post","service","product"]),
  name: z.enum(["profile_view","post_view","service_view","product_view","contact_click","social_click","external_shop_click","profile_shared"]),
  nonce: uuid, source: z.string().max(253).refine((host) => /^[a-z0-9.-]*$/.test(host)).optional(),
});
export async function POST(request: Request) {
  if (!sameOrigin(request)) return apiError("Request origin is invalid.", 403);
  if (!request.headers.get("user-agent") || /bot|crawler|spider|preview|fetcher/i.test(request.headers.get("user-agent") ?? "")) return new Response(null, { status: 204 });
  const incoming = event.safeParse(await readJson(request, 1500).catch(() => null));
  if (!incoming.success) return apiError("Invalid analytics event.", 422);
  const { profile, target, kind, name, nonce, source } = incoming.data;
  if ((name.endsWith("_view") && name !== kind + "_view") || (name === "external_shop_click" && kind !== "product") ||
    (["social_click","profile_shared"].includes(name) && kind !== "profile")) return apiError("Invalid event target.", 422);
  try {
    if (!await rateAllowed(request, "event", 180, 60)) return apiError("Too many events.", 429, { "Retry-After": "60" });
    const jar = await cookies(), previous = uuid.safeParse(jar.get("myapp-visit")?.value);
    const visitor = previous.success ? previous.data : randomUUID();
    const admin = privilegedDb();
    if (jar.getAll().some(({ name: key }) => key.startsWith("sb-") && key.includes("-auth-token"))) {
      const db = await sessionDb();
      const { data } = await db.auth.getClaims();
      if (data?.claims.sub) {
        const owner = await db.from("profiles").select("id").eq("owner_id", data.claims.sub).maybeSingle();
        if (owner.error) throw new Error("Couldn’t verify viewer");
        if (owner.data?.id === profile) return new Response(null, { status: 204 });
      }
    }
    const session = digest("visit/" + visitor);
    const { error } = await admin.rpc("record_event", {
      p_profile: profile, p_target: target, p_kind: kind, p_name: name, p_session: session,
      p_source: source && source !== new URL(appOrigin()).hostname ? source : "",
      p_dedupe: digest([profile, target, name, session, name.endsWith("_view") ? "view" : nonce].join("/")),
    });
    if (error) throw new Error("Couldn’t record event");
    const response = new NextResponse(null, { status: 204, headers: { "Cache-Control": "no-store" } });
    response.cookies.set("myapp-visit", visitor, { maxAge: 1800, path: "/", sameSite: "lax", httpOnly: true, secure: appOrigin().startsWith("https:") });
    return response;
  } catch {
    console.error("Analytics recording failed");
    return apiError("Event could not be recorded.", 503);
  }
}
