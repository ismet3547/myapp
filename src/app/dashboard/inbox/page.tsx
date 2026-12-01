import Link from "next/link";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { dashboardContext, dataOrThrow } from "@/lib/data";
import { inquiryNames, listPageSize } from "@/lib/brand";
import { pagination } from "@/lib/public-data";
import { Empty, PageHeading } from "@/components/ui";

export const metadata = { title:"Inbox" };
export default async function Page({searchParams}:{searchParams:Promise<{kind?:string;state?:string;q?:string;page?:string}>}) {
  const {profile,db}=await dashboardContext(), filters=await searchParams;
  const q=typeof filters.q==="string"?filters.q.slice(0,100).trim():"", page=pagination(filters.page), start=(page-1)*listPageSize;
  const state=["new","contacted","accepted","completed","declined","archived"].includes(filters.state??"")?filters.state:"";
  const kind=filters.kind && filters.kind in inquiryNames ? filters.kind : "";
  let query=db.from("inbox_items").select("*").eq("profile_id",profile.id).order("created_at",{ascending:false}).order("id").range(start,start+listPageSize);
  if (state) query=query.eq("inbox_state",state);
  else query=query.is("archived_at",null);
  if (kind) query=query.eq("kind",kind);
  if (q) {
    const escaped=q.replace(/[\\%_]/g,"\\$&").replace(/["(),]/g," ");
    query=query.or('customer_name.ilike."%'+escaped+'%",customer_email.ilike."%'+escaped+'%"');
  }
  const requests=dataOrThrow(await query);
  const nav=(next:number)=>"/dashboard/inbox?"+new URLSearchParams({page:String(next),q,kind,state:state??""});
  return <><PageHeading title="Inbox">Review booking requests, quotes, and customer questions.</PageHeading>
    <form className="toolbar"><input className="search-input" name="q" aria-label="Search inquiries" defaultValue={q} placeholder="Search name or email" />
      <select className="search-input" name="kind" aria-label="Inquiry type" defaultValue={kind}><option value="">All types</option>{Object.entries(inquiryNames).map(([value,label])=><option key={value} value={value}>{label}</option>)}</select>
      <select className="search-input" name="state" aria-label="Inquiry status" defaultValue={state}><option value="">Current inquiries</option>{["New","Contacted","Accepted","Completed","Declined","Archived"].map((item)=><option key={item} value={item.toLowerCase()}>{item}</option>)}</select>
      <button className="button secondary">Apply</button></form>
    {requests.length?<section className="panel inbox-list">{requests.slice(0,listPageSize).map((item)=><Link key={item.id} href={"/dashboard/inbox/"+item.id} className={"inbox-row"+(!item.read_at?" unread":"")}>
      <div className="inbox-dot" aria-label={item.read_at?"Read":"Unread"}/><div><h2>{item.customer_name}</h2><p>{item.message||item.customer_email}</p></div>
      <div><span className="status-pill">{inquiryNames[item.kind as keyof typeof inquiryNames]} · {item.booking_status??item.inbox_state}</span><small>{item.created_at&&new Intl.DateTimeFormat("en",{dateStyle:"medium",timeZone:profile.timezone}).format(new Date(item.created_at))}</small></div>
      <ArrowRight size={16} /></Link>)}</section>:<Empty title={q||kind||state?"No matching requests":"Your inbox is ready"}>{q||kind||state?"Try a different search or filter.":"New visitor inquiries and booking requests will appear here."}</Empty>}
    {(page>1||requests.length>listPageSize)&&<div className="pagination">{page>1&&<Link className="button secondary" href={nav(page-1)}><ArrowLeft size={16}/> Previous</Link>}{requests.length>listPageSize&&<Link className="button secondary" href={nav(page+1)}>Next <ArrowRight size={16}/></Link>}</div>}
  </>;
}
