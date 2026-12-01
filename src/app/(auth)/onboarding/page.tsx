import { redirect } from "next/navigation";
import { ArrowRight } from "lucide-react";
import { ActionForm, Submit } from "@/components/action-form";
import { CategoryField, ContactFields, ProfileFields } from "@/components/profile-fields";
import { UsernameCheck } from "@/components/username-check";
import { DetectedZone } from "@/components/detected-zone";
import { Field } from "@/components/ui";
import { accountContext, dataOrThrow } from "@/lib/data";
import { appOrigin } from "@/lib/server-config";
import { claim, onboarding } from "@/lib/profile-actions";
import { pageData } from "@/lib/public-data";
import { ProfileView } from "@/components/profile-view";

const titles = ["Claim your identity", "Choose what you do", "Build your profile", "Choose how customers connect", "Your page is ready"];
const descriptions = [
  "Pick a name and claim the link you’ll share with customers.",
  "Start with section labels and actions suited to your work. You can change these later.",
  "Give visitors a feel for who you are. You can come back to any optional field.",
  "Choose which requests arrive in your inbox and which contact links appear publicly.",
  "Review your page and publish whenever you’re ready.",
];

export default async function Page() {
  const { db, profile } = await accountContext();
  if (profile?.onboarded_at) redirect("/dashboard");
  const step = profile?.onboarding_step ?? 1;
  const categories = step === 2 ? dataOrThrow(await db.from("categories").select("*").order("name")) : [];
  const settings = profile && step === 4 ? dataOrThrow(await db.from("profile_settings").select("*").eq("profile_id",profile.id).single()) : null;
  const contacts = profile && step === 4 ? dataOrThrow(await db.from("profile_contacts").select("*").eq("profile_id",profile.id)) : [];
  const preview = profile && step === 5 ? await pageData(profile,1,"",true) : null;
  return <section className={"onboarding-panel" + (preview ? " onboarding-preview" : "")}>
    <p className="eyebrow">Step {step} of 5</p>
    <div className="onboarding-progress" aria-hidden="true">{titles.map((title,index) => <span key={title} className={index < step ? "done" : ""} />)}</div>
    <h1>{titles[step-1]}</h1><p>{descriptions[step-1]}</p>
    {preview && <div className="onboarding-live"><ProfileView data={preview} origin={appOrigin()} preview /></div>}
    <ActionForm action={profile ? onboarding : claim}>
      {!profile && <><Field label="Display name"><input name="display_name" required maxLength={80} autoComplete="name" placeholder="Your name or business" /></Field><UsernameCheck domain={new URL(appOrigin()).host} inline /><DetectedZone /></>}
      {profile && step === 2 && <CategoryField categories={categories} selected={profile.category_id} />}
      {profile && step === 3 && <ProfileFields profile={profile} />}
      {settings && <ContactFields settings={settings} contacts={contacts} />}
      {step < 5 ? <Submit>Continue <ArrowRight size={17} /></Submit> : <div className="form-actions"><Submit name="intent" value="publish">Publish my page <ArrowRight size={17} /></Submit><Submit name="intent" value="draft" variant="secondary">Finish as draft</Submit></div>}
    </ActionForm>
  </section>;
}
