import Link from "next/link";
import { administrator, dataOrThrow } from "@/lib/data";
import { pagination } from "@/lib/public-data";
import { Empty, PageHeading } from "@/components/ui";
export default async function Page({searchParams}:{searchParams:Promise<{q?:string;page?:string}>}){
  const {admin,userId}=await administrator(), filters=await searchParams;
  const q=typeof filters.q==="string"?filters.q.trim().slice(0,100):"", page=pagination(filters.page);
  const users=dataOrThrow(await admin.rpc("list_accounts",{p_actor:userId,p_search:q,p_offset:(page-1)*25}));
  const url=(next:number)=>"/admin/users?"+new URLSearchParams({q,page:String(next)});
  return <><PageHeading title="Registered accounts"/><form className="row-actions"><input className="search-input admin-search" name="q" aria-label="Search accounts" defaultValue={q} placeholder="Email or username"/><button className="button secondary">Search</button></form>
    {users.length?<section className="panel"><table className="data-table"><thead><tr><th scope="col">Email</th><th scope="col">Username</th><th scope="col">Created</th></tr></thead><tbody>
      {users.slice(0,25).map((user)=><tr key={user.id}><td>{user.email}</td><td>{user.username||"Unclaimed"}</td><td>{new Date(user.created_at).toLocaleDateString("en")}</td></tr>)}</tbody></table></section>:<Empty title="No matching accounts">Try a different email or username.</Empty>}
    <div className="row-actions">{page>1&&<Link className="button secondary" href={url(page-1)}>Previous</Link>}{users.length>25&&<Link className="button secondary" href={url(page+1)}>Next</Link>}</div></>;
}
