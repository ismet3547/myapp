import Link from "next/link";
import { administrator, dataOrThrow } from "@/lib/data";
import { pagination } from "@/lib/public-data";
import { reportReasons } from "@/lib/brand";
import { Empty, PageHeading } from "@/components/ui";
import { ModerationForm } from "@/components/moderation-form";
export default async function Page({searchParams}:{searchParams:Promise<{state?:string;page?:string}>}){
  const {admin}=await administrator(), filters=await searchParams;
  const state=filters.state==="resolved"||filters.state==="dismissed"?filters.state:"open",page=pagination(filters.page);
  const reports=dataOrThrow(await admin.from("reports").select("*").eq("status",state).order("created_at",{ascending:false}).order("id").range((page-1)*25,page*25));
  const ids=reports.map(({profile_id})=>profile_id).filter((id):id is string=>Boolean(id));
  const names=ids.length?new Map(dataOrThrow(await admin.from("profiles").select("id,username").in("id",ids)).map((item)=>[item.id,item.username])):new Map();
  const url=(next:number)=>"/admin/reports?"+new URLSearchParams({state,page:String(next)});
  return <><PageHeading title="Reports"/><nav className="row-actions" aria-label="Report status">{["open","resolved","dismissed"].map((item)=><Link className={"button "+(item===state?"primary":"secondary")} key={item} href={"/admin/reports?state="+item}>{item}</Link>)}</nav>
    {reports.length?<section className="panel">{reports.slice(0,25).map((item)=><details className="moderation-row" key={item.id}>
      <summary>{reportReasons[item.reason as keyof typeof reportReasons]} · {item.target_type} · {new Date(item.created_at).toLocaleDateString("en")}</summary>
      <p>{item.profile_id && names.has(item.profile_id) ? "@"+names.get(item.profile_id) : "Account removed"} · {item.target_id}</p>
      {item.detail&&<p className="message-copy">{item.detail}</p>}
      {state==="open"&&<div className="dashboard-panels"><ModerationForm id={item.id} type="report" intents={["resolve","dismiss"]}/>
        {item.profile_id&&<ModerationForm id={item.target_id} type={item.target_type} intents={item.target_type==="profile"?["suspend"]:["remove"]}/>}</div>}
    </details>)}</section>:<Empty title={"No "+state+" reports"}>Visitor reports will appear here.</Empty>}
    <div className="row-actions">{page>1&&<Link className="button secondary" href={url(page-1)}>Previous</Link>}{reports.length>25&&<Link className="button secondary" href={url(page+1)}>Next</Link>}</div></>;
}
