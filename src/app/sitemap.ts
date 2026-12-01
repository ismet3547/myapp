import type { MetadataRoute } from "next";
import { connection } from "next/server";
import { anonymousDb } from "@/lib/supabase/clients";
import { dataOrThrow } from "@/lib/data";
import { appOrigin } from "@/lib/server-config";

export default async function sitemap():Promise<MetadataRoute.Sitemap>{
  await connection();
  const origin=appOrigin(),db=anonymousDb();
  const items:MetadataRoute.Sitemap=["/","/features","/examples","/pricing","/terms","/privacy"].map((url)=>({url:origin+url}));
  const entities=[["posts","p"],["services","s"],["products","products"]] as const;
  const usernames=new Map<string,string>();
  for (let offset=0;;offset+=500) {
    const profiles=dataOrThrow(await db.from("profiles").select("id,username,updated_at").order("id").range(offset,offset+499));
    for (const row of profiles) { usernames.set(row.id,row.username); items.push({url:origin+"/"+row.username,lastModified:row.updated_at}); }
    if (profiles.length<500||items.length>=49000) break;
  }
  for (const [table,segment] of entities) {
    for (let offset=0;items.length<49000;offset+=500) {
      const rows=dataOrThrow(await db.from(table).select("slug,profile_id,updated_at").order("id").range(offset,offset+499));
      for (const row of rows) {
        const username=usernames.get(row.profile_id);
        if (username) items.push({url:origin+"/"+username+"/"+segment+"/"+row.slug,lastModified:row.updated_at});
      }
      if (rows.length<500) break;
    }
  }
  return items.slice(0,50000);
}
