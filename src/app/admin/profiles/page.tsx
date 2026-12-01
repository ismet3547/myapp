import Link from "next/link";
import { administrator, dataOrThrow } from "@/lib/data";
import { pagination } from "@/lib/public-data";
import { Empty, PageHeading } from "@/components/ui";
import { ModerationForm } from "@/components/moderation-form";
export default async function Page({searchParams}:{searchParams:Promise<{q?:string;page?:string}>}){
  const {admin}=await administrator(), filters=await searchParams;
  const q=typeof filters.q==="string"?filters.q.trim().slice(0,60):"", page=pagination(filters.page);
  let query=admin.from("profiles").select("id,username,display_name,published_at,suspended_at,deleting_at").order("created_at",{ascending:false}).order("id").range((page-1)*25,page*25);
  if(q) query=query.ilike("username","%"+q.replace(/[\\%_]/g,"\\$&")+"%");
  const profiles=dataOrThrow(await query);
  const url=(next:number)=>"/admin/profiles?"+new URLSearchParams({q,page:String(next)});
  return <><PageHeading title="Profiles"/><form className="row-actions"><input name="q" aria-label="Search profiles" className="search-input admin-search" placeholder="Username" defaultValue={q}/><button className="button secondary">Search</button></form>
    <section className="panel">{profiles.length?profiles.slice(0,25).map((item)=><details className="moderation-row" key={item.id}>
      <summary>{item.display_name} · @{item.username} · {item.deleting_at?"Deleting":item.suspended_at?"Suspended":item.published_at?"Published":"Draft"}</summary>
      {item.published_at&&!item.suspended_at&&!item.deleting_at&&<Link href={"/"+item.username} className="inline-link">View profile</Link>}
      {!item.deleting_at&&<ModerationForm id={item.id} type="profile" intents={item.suspended_at?["restore"]:["suspend"]}/>}
    </details>):<Empty title="No matching profiles">Search for a different username.</Empty>}</section>
    <div className="row-actions">{page>1&&<Link className="button secondary" href={url(page-1)}>Previous</Link>}{profiles.length>25&&<Link className="button secondary" href={url(page+1)}>Next</Link>}</div></>;
}
