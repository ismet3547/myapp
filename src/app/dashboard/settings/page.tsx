import Link from "next/link";
import { redirect } from "next/navigation";
import { Download, LogOut } from "lucide-react";
import { dashboardContext } from "@/lib/data";
import { deleteAccount, changePassword } from "@/lib/account-actions";
import { logout } from "@/lib/auth-actions";
import { ActionForm, Submit } from "@/components/action-form";
import { Field, PageHeading } from "@/components/ui";
export const metadata={title:"Settings"};
export default async function Page({searchParams}:{searchParams:Promise<{signout?:string}>}) {
  const {db,profile}=await dashboardContext();
  const { data: { user }, error } = await db.auth.getUser();
  if (error || !user) redirect("/login");
  const filters = await searchParams;
  const passwordAccount=user?.identities?.some((item)=>item.provider==="email");
  return <><PageHeading title="Settings">Manage account access and your data.</PageHeading>
    {filters.signout==="failed"&&<p className="form-error" role="alert">Couldn’t sign out. Try again.</p>}
    <section className="panel detail-panel form-panel"><h2>Account</h2><p className="small-muted">{user?.email} · @{profile.username}</p>
      <div className="row-actions"><form action={logout}><button className="button secondary"><LogOut size={16}/> Log out</button></form><Link className="button secondary" href="/dashboard/billing">Plan and billing</Link></div></section>
    {passwordAccount&&<section className="panel detail-panel form-panel"><h2>Change password</h2><ActionForm action={changePassword}>
      <Field label="Current password"><input name="current" type="password" autoComplete="current-password" required minLength={8}/></Field>
      <Field label="New password"><input name="next" type="password" autoComplete="new-password" required minLength={8}/></Field><Submit variant="secondary">Update password</Submit>
    </ActionForm></section>}
    <section className="panel detail-panel form-panel"><h2>Export your data</h2><p>Download your profile, content, and inbox records as JSON. The file contains private customer information.</p>
      <div><Link className="button secondary" href="/dashboard/settings/export" download prefetch={false}><Download size={16}/> Download data</Link></div></section>
    <section className="panel detail-panel form-panel"><h2>Delete your account</h2><p>Your page will become unavailable immediately. We’ll then permanently remove your account and its website data.</p>
      <ActionForm action={deleteAccount}><Field label={"Type "+profile.username+" to confirm"}><input name="confirmation" autoComplete="off" required/></Field>
        <Submit variant="danger" confirm="Permanently delete this account and its data?">Delete account</Submit></ActionForm></section>
  </>;
}
