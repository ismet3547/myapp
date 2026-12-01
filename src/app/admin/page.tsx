import { administrator, dataOrThrow } from "@/lib/data";
import { Empty, PageHeading } from "@/components/ui";
import { ModerationForm } from "@/components/moderation-form";
export default async function Page() {
  const {admin}=await administrator();
  const [profiles,reports,posts,services,products,audit]=await Promise.all([
    admin.from("profiles").select("id",{count:"exact",head:true}).not("published_at","is",null).is("suspended_at",null).is("deleting_at",null),
    admin.from("reports").select("id",{count:"exact",head:true}).eq("status","open"),
    admin.from("posts").select("id,title,profile_id",{count:"exact"}).not("published_at","is",null).is("removed_at",null).order("published_at",{ascending:false}).limit(12),
    admin.from("services").select("id,name").eq("active",true).is("removed_at",null).order("created_at",{ascending:false}).limit(8),
    admin.from("products").select("id,name").not("published_at","is",null).is("removed_at",null).order("created_at",{ascending:false}).limit(8),
    admin.from("moderation_actions").select("*").order("created_at",{ascending:false}).limit(25),
  ]);
  for (const result of [profiles,reports,posts]) if (result.error) throw new Error("Couldn’t load platform metrics.");
  const published=[...dataOrThrow(posts).map(({id,title})=>({id,title,type:"post"})),
    ...dataOrThrow(services).map(({id,name})=>({id,title:name,type:"service"})),...dataOrThrow(products).map(({id,name})=>({id,title:name,type:"product"}))];
  const history=dataOrThrow(audit);
  return <><PageHeading title="Administration">Review public content and platform activity.</PageHeading>
    <div className="metrics-grid">{[["Public profiles",profiles.count],["Published posts",posts.count],["Open reports",reports.count]].map(([label,count])=><div className="metric" key={label}><span>{label}</span><strong>{count??0}</strong></div>)}</div>
    <div className="dashboard-panels"><section className="panel"><h2>Recently published content</h2>
      {published.length ? published.map((item)=><details className="moderation-row" key={item.id}><summary>{item.title} · {item.type}</summary><ModerationForm type={item.type} id={item.id} intents={["remove"]}/></details>) :
        <Empty title="No published content">Recently published items will appear here.</Empty>}</section>
      <section className="panel"><h2>Moderation history</h2>{history.length ? <ul className="notes-list">{history.map((item)=><li key={item.id}><strong>{item.action} · {item.target_type}</strong><p>{item.reason}</p><small>{new Date(item.created_at).toLocaleString("en")}</small></li>)}</ul> :
        <Empty title="No moderation actions">Actions are recorded with the reason and date.</Empty>}</section></div></>;
}
