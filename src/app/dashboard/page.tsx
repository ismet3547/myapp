import Link from "next/link";
import { ArrowRight, ArrowUpRight, CheckCircle2, Circle, ImagePlus, Inbox, PackagePlus, Plus } from "lucide-react";
import { dashboardContext, dataOrThrow } from "@/lib/data";
import { dashboardAnalytics } from "@/lib/analytics";
import { appOrigin } from "@/lib/server-config";
import { Share } from "@/components/public-interactions";
import { Empty, PageHeading } from "@/components/ui";
import { inquiryNames } from "@/lib/brand";

export const metadata = { title: "Overview" };
export default async function Page() {
  const { profile, db, userId } = await dashboardContext();
  const [stats, inboxResult, contentResult, servicesResult] = await Promise.all([
    dashboardAnalytics(profile.id,userId,7),
    db.from("inbox_items").select("*").eq("profile_id",profile.id).is("archived_at",null).order("created_at",{ascending:false}).limit(4),
    db.from("posts").select("id,title,published_at").eq("profile_id",profile.id).not("published_at","is",null).is("removed_at",null).order("published_at",{ascending:false}).limit(4),
    db.from("services").select("id").eq("profile_id",profile.id).eq("active",true).is("removed_at",null).limit(1),
  ]);
  const requests = dataOrThrow(inboxResult), posts = dataOrThrow(contentResult), hasService = dataOrThrow(servicesResult).length > 0;
  const publicUrl = appOrigin() + "/" + profile.username;
  const publish = Boolean(profile.published_at && !profile.suspended_at);
  const tasks = [
    ["Publish your page",publish,"/dashboard/profile"], ["Add a cover photo",Boolean(profile.cover_media_id),"/dashboard/profile"],
    ["Publish your first post",posts.length>0,"/dashboard/content/new"], ["Offer a service",hasService,"/dashboard/services?new=1"],
  ] as const;
  return <>
    <PageHeading title={"Welcome, " + profile.display_name.split(/\s+/)[0]} action={<Link href="/dashboard/content/new" className="button primary"><Plus size={17} /> New post</Link>}>Manage your work and see what’s happening on your page.</PageHeading>
    <section className="dashboard-link-card"><div><p className="eyebrow">Your professional page</p><h2>{profile.display_name}</h2><p className="url-text">{new URL(publicUrl).host}/{profile.username}</p></div>
      <div className="row-actions">{publish && <Share compact title={profile.display_name} url={publicUrl} />}<Link href={publish ? "/"+profile.username : "/dashboard/profile/preview"} className="button secondary" prefetch={false}>{publish ? "View public page" : "Preview page"} <ArrowUpRight size={16} /></Link></div></section>
    <div className="dashboard-section-title"><h2>Activity</h2><Link className="inline-link" href="/dashboard/analytics">Last 7 days <ArrowRight size={14} /></Link></div>
    <div className="metrics-grid">{[["Profile views",stats.profileViews],["Contact clicks",stats.contactClicks],["Booking requests",stats.bookings],["Product inquiries",stats.products]].map(([label,value]) => <div className="metric" key={label}><span>{label}</span><strong>{value}</strong></div>)}</div>
    {tasks.some(([,done]) => !done) && <section className="panel task-panel"><div><h2>Finish setting up</h2><p className="small-muted">{tasks.filter(([,done]) => done).length} of {tasks.length} tasks complete</p></div><ul>
      {tasks.map(([label,done,href]) => <li key={label}>{done ? <CheckCircle2 size={16} /> : <Circle size={16} />}<Link href={href}>{label}</Link></li>)}</ul></section>}
    <div className="dashboard-panels">
      <section className="panel"><header><h2>Recent requests</h2><Link href="/dashboard/inbox" className="inline-link">Inbox <ArrowRight size={14}/></Link></header>
        {requests.length ? <ul className="dashboard-rows">{requests.map((item) => <li key={item.id}><Link href={"/dashboard/inbox/"+item.id}><strong>{item.customer_name}</strong><small>{inquiryNames[item.kind as keyof typeof inquiryNames]} · {item.inbox_state}</small></Link></li>)}</ul> : <Empty title="Your inbox is ready">Visitor inquiries will appear here.</Empty>}</section>
      <section className="panel"><header><h2>Recent published work</h2><Link href="/dashboard/content" className="inline-link">Content <ArrowRight size={14}/></Link></header>
        {posts.length ? <ul className="dashboard-rows">{posts.map((post) => <li key={post.id}><Link href={"/dashboard/content/"+post.id+"/edit"}><strong>{post.title}</strong><small>Published</small></Link></li>)}</ul> : <Empty title="Start with a photo" action={<Link href="/dashboard/content/new" className="button secondary"><ImagePlus size={16}/> Create a post</Link>}>Add a project, result, or update to your page.</Empty>}</section>
    </div>
    <div className="row-actions"><Link href="/dashboard/services?new=1" className="button secondary"><Plus size={16} /> Add a service</Link><Link href="/dashboard/products?new=1" className="button secondary"><PackagePlus size={17}/> Add a product</Link><Link href="/dashboard/inbox" className="button secondary"><Inbox size={16}/> Open inbox</Link></div>
  </>;
}
