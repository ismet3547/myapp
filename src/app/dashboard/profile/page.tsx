import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { ActionForm, Submit } from "@/components/action-form";
import { CategoryField, ContactFields, ProfileFields } from "@/components/profile-fields";
import { Field, PageHeading } from "@/components/ui";
import { dashboardContext, dataOrThrow } from "@/lib/data";
import { identity } from "@/lib/public-data";
import { togglePublication, updateProfile } from "@/lib/profile-actions";

export const metadata = { title: "My page" };
export default async function Page() {
  const { profile, db } = await dashboardContext();
  const [categoriesResult, person] = await Promise.all([db.from("categories").select("*").order("name"),identity(db,profile,true)]);
  const categories = dataOrThrow(categoriesResult);
  const visible = profile.published_at && !profile.suspended_at;
  return <>
    <PageHeading title="My page" action={<Link className="button secondary" href="/dashboard/profile/preview">Preview page <ArrowUpRight size={16} /></Link>}>Edit your professional identity, photos, and contact preferences.</PageHeading>
    <section className="panel publication-panel"><div><h2>{profile.suspended_at ? "Page suspended" : visible ? "Page is published" : "Page is private"}</h2><p className="small-muted">/{profile.username} · Your username is permanent.</p></div>
      {!profile.suspended_at && <ActionForm action={togglePublication}><input type="hidden" name="publish" value={visible ? "no" : "yes"} /><Submit variant={visible ? "secondary" : "primary"}>{visible ? "Unpublish page" : "Publish page"}</Submit></ActionForm>}</section>
    <div className="row-actions profile-shortcuts"><Link className="button secondary" href="/dashboard/appearance">Appearance</Link><Link className="button secondary" href="/dashboard/services">Services</Link><Link className="button secondary" href="/dashboard/products">Products</Link><Link className="button secondary" href="/dashboard/analytics">Analytics</Link><Link className="button secondary" href="/dashboard/settings">Settings</Link></div>
    <section className="panel form-panel"><ActionForm action={updateProfile}>
      <ProfileFields profile={profile} />
      <CategoryField categories={categories} selected={profile.category_id} />
      <ContactFields settings={person.settings} contacts={person.contacts} />
      <details className="field-group"><summary>Social links</summary>
        {Array.from({ length: 6 }, (_, index) => <div className="form-grid social-fields" key={index}>
          <Field label={"Link " + (index + 1) + " name"}><input name={"social_label_" + index} defaultValue={person.socials[index]?.label} maxLength={24} placeholder="Instagram" /></Field>
          <Field label={"Link " + (index + 1) + " URL"}><input name={"social_url_" + index} defaultValue={person.socials[index]?.url} type="url" maxLength={400} placeholder="https://…" /></Field>
        </div>)}
      </details>
      <Submit>Save profile</Submit>
    </ActionForm></section>
  </>;
}
