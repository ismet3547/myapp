import Link from "next/link";
import { dashboardContext } from "@/lib/data";
import { dashboardAnalytics } from "@/lib/analytics";
import { Empty, PageHeading } from "@/components/ui";
export const metadata={title:"Analytics"};
export default async function Page({searchParams}:{searchParams:Promise<{days?:string}>}) {
  const {profile,userId}=await dashboardContext(), days=(await searchParams).days==="30"?30:7;
  const stats=await dashboardAnalytics(profile.id,userId,days);
  const items=[["Profile views",stats.profileViews],["Unique sessions",stats.sessions],["Contact clicks",stats.contactClicks],["Submitted inquiries",stats.inquiries],
    ["Booking requests",stats.bookings],["Accepted bookings",stats.accepted],["Product inquiries",stats.products]];
  const max=Math.max(1,...stats.days.map(({views})=>views));
  return <><PageHeading title="Analytics" action={<nav className="row-actions" aria-label="Date range">
      <Link href="/dashboard/analytics?days=7" className={"button "+(days===7?"primary":"secondary")} aria-current={days===7?"page":undefined}>7 days</Link>
      <Link href="/dashboard/analytics?days=30" className={"button "+(days===30?"primary":"secondary")} aria-current={days===30?"page":undefined}>30 days</Link>
    </nav>}>See which pages draw interest and which visits lead to a request.</PageHeading>
    <div className="metrics-grid">{items.map(([label,value])=><div className="metric" key={label}><span>{label}</span><strong>{value}</strong></div>)}</div>
    <section className="panel chart-panel"><h2>Daily profile views</h2>
      {stats.profileViews>0?<><div className="bar-chart" aria-hidden="true" style={{gridTemplateColumns:"repeat("+stats.days.length+",minmax(0,1fr))"}}>
        {stats.days.map(({date,views})=><div key={date} title={date+": "+views}><span style={{height:Math.max(1,views/max*100)+"%"}}/></div>)}
      </div><details><summary>View daily counts</summary><table className="data-table"><thead><tr><th scope="col">Date ({profile.timezone})</th><th scope="col">Views</th></tr></thead>
        <tbody>{stats.days.map((row)=><tr key={row.date}><td>{row.date}</td><td>{row.views}</td></tr>)}</tbody></table></details></>:<Empty title="No profile views in this period">Share your page to start collecting visits.</Empty>}
    </section>
    <div className="dashboard-panels"><section className="panel"><h2>Popular posts</h2>
      {stats.posts.length?<ul className="dashboard-rows">{stats.posts.map((post)=><li key={post.id}><Link href={"/"+profile.username+"/p/"+post.slug}><strong>{post.title}</strong><small>{post.views} views</small></Link></li>)}</ul>:<Empty title="No post views yet">Views appear after visitors open your published posts.</Empty>}</section>
      <section className="panel"><h2>Traffic sources</h2>
        {stats.sources.length?<ul className="dashboard-rows">{stats.sources.map((source)=><li key={source.source}><div><strong>{source.source||"Direct"}</strong><small>{source.views} views</small></div></li>)}</ul>:<Empty title="No sources yet">Referring sites appear when a visitor’s browser shares one.</Empty>}</section></div>
  </>;
}
