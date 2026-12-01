import { availability, contactKinds } from "@/lib/brand";
import type { Tables } from "@/lib/database.types";
import { Field } from "./ui";
import { ImageUploader } from "./image-uploader";

export function ProfileFields({ profile }: { profile: Tables<"profiles"> }) {
  return <>
    <div className="form-grid"><Field label="Display name"><input name="display_name" defaultValue={profile.display_name} maxLength={80} required /></Field>
      <Field label="Professional title"><input name="title" defaultValue={profile.title} maxLength={120} placeholder="Editorial photographer" /></Field></div>
    <Field label="Short biography"><textarea name="bio" defaultValue={profile.bio} maxLength={600} placeholder="Write a little about your work." /></Field>
    <div className="form-grid"><Field label="City"><input name="city" defaultValue={profile.city} maxLength={80} autoComplete="address-level2" /></Field>
      <Field label="Country"><input name="country" defaultValue={profile.country} maxLength={80} autoComplete="country-name" /></Field>
      <Field label="Time zone" hint="Use an IANA zone such as America/New_York."><input name="timezone" defaultValue={profile.timezone} required /></Field>
      <Field label="Availability"><select name="availability" defaultValue={profile.availability}>{Object.entries(availability).map(([value,label]) => <option key={value} value={value}>{label}</option>)}</select></Field></div>
    <label className="check-field"><input type="checkbox" name="remote_available" defaultChecked={profile.remote_available} /> Available remotely</label>
    <div className="form-grid">
      <ImageUploader label="Profile photo" name="avatar" initial={profile.avatar_media_id ? [{id:profile.avatar_media_id,alt:""}] : []} />
      <ImageUploader label="Cover image" name="cover" initial={profile.cover_media_id ? [{id:profile.cover_media_id,alt:""}] : []} />
    </div>
  </>;
}

export function ContactFields({ settings, contacts }: { settings: Tables<"profile_settings">; contacts: Tables<"profile_contacts">[] }) {
  const options = [
    ["booking_enabled","Booking requests", settings.booking_enabled],
    ["quote_enabled","Quote requests", settings.quote_enabled],
    ["contact_enabled","General inquiries", settings.contact_enabled],
    ["product_inquiries_enabled","Product inquiries", settings.product_inquiries_enabled],
  ] as const;
  const labels = { email: "Public email", phone: "Public phone", whatsapp: "WhatsApp", website: "Website" };
  return <>
    <fieldset className="field-group"><legend>Visitor forms</legend><div className="form-grid">{options.map(([key,label,on]) => <label key={key} className="check-field"><input type="checkbox" name={key} defaultChecked={on} />{label}</label>)}</div><p className="small-muted">Booking requires an active service. Requests arrive in your inbox.</p></fieldset>
    <fieldset className="field-group"><legend>Contact links</legend><div className="form-grid">{contactKinds.map((kind) => {
      const entry = contacts.find((item) => item.kind === kind);
      return <div className="form-stack contact-toggle" key={kind}><Field label={labels[kind]}>
        <input name={"contact_" + kind} defaultValue={entry?.value} placeholder={kind === "website" ? "https://example.com" : kind === "email" ? "hello@example.com" : "+14155552671"} maxLength={400} />
      </Field><label className="check-field"><input type="checkbox" name={"enable_" + kind} defaultChecked={entry?.enabled} /> Show on page</label></div>;
    })}</div></fieldset>
  </>;
}

export function CategoryField({ categories, selected }: { categories: Tables<"categories">[]; selected: string | null }) {
  return <Field label="Category"><select name="category_id" defaultValue={selected ?? ""} required>
    <option value="" disabled>Select a category</option>{categories.map(({ id, name }) => <option key={id} value={id}>{name}</option>)}
  </select></Field>;
}
