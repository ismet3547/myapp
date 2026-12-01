import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { ActionForm, Submit } from "./action-form";
import { Field, PageHeading } from "./ui";
import { ImageUploader } from "./image-uploader";
import { dashboardContext, dataOrThrow, optionalData } from "@/lib/data";
import { uuid } from "@/lib/domain";
import { savePost } from "@/lib/content-actions";
import { imageLimit } from "@/lib/brand";

export async function PostEditor({ id }: { id?: string }) {
  if (id && !uuid.safeParse(id).success) notFound();
  const { db, profile } = await dashboardContext();
  const [postResult, mediaResult, serviceResult, productResult] = await Promise.all([
    id ? db.from("posts").select("*").eq("id",id).eq("profile_id",profile.id).is("removed_at",null).maybeSingle() : Promise.resolve({data:null,error:null}),
    id ? db.from("post_media").select("media_id,alt").eq("post_id",id).eq("profile_id",profile.id).order("position") : Promise.resolve({data:[],error:null}),
    db.from("services").select("id,name").eq("profile_id",profile.id).is("removed_at",null).order("position"),
    db.from("products").select("id,name").eq("profile_id",profile.id).is("removed_at",null).order("position"),
  ]);
  const post = optionalData(postResult), media = dataOrThrow(mediaResult);
  if (id && !post) notFound();
  return <><Link href="/dashboard/content" className="inline-link editor-back"><ArrowLeft size={16}/> Back to content</Link>
    <PageHeading title={post ? "Edit post" : "Create a post"}>Share a project, a result, or something you’re working on.</PageHeading>
    <section className="panel form-panel"><ActionForm action={savePost}>
      {id && <input name="id" type="hidden" value={id} />}
      <ImageUploader label="Post photos" name="images" initial={media.map((item) => ({id:item.media_id,alt:item.alt}))} max={imageLimit} altText />
      <Field label="Title"><input name="title" defaultValue={post?.title} placeholder="Give your work a title" required maxLength={120} /></Field>
      <Field label="Caption"><textarea name="description" defaultValue={post?.description} placeholder="Tell the story behind these photos." maxLength={3000} /></Field>
      <div className="form-grid">
        <Field label="Content type"><select name="kind" defaultValue={post?.kind ?? "update"}><option value="update">Update</option><option value="project">Project</option><option value="result">Result</option></select></Field>
        <Field label="Tag (optional)"><input name="tag" defaultValue={post?.tag} maxLength={36} /></Field>
        <Field label="Location (optional)"><input name="location" defaultValue={post?.location} maxLength={100} /></Field>
        <Field label="Visitor action"><select name="action" defaultValue={post?.action ?? "default"}><option value="default">Use the linked listing or profile default</option><option value="contact">Contact me</option><option value="quote">Request a quote</option><option value="booking">Request a booking</option><option value="product">Inquire about a product</option></select></Field>
        <Field label="Linked service"><select name="service_id" defaultValue={post?.service_id ?? ""}><option value="">None</option>{dataOrThrow(serviceResult).map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</select></Field>
        <Field label="Linked product"><select name="product_id" defaultValue={post?.product_id ?? ""}><option value="">None</option>{dataOrThrow(productResult).map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</select></Field>
      </div>
      <label className="check-field"><input type="checkbox" name="pinned" defaultChecked={post?.pinned} /> Pin this post to the top of your work</label>
      <div className="form-actions"><Submit name="intent" value="publish">{post?.published_at ? "Save changes" : "Publish post"}</Submit><Submit variant="secondary" name="intent" value="draft" confirm={post?.published_at ? "Move this published post to drafts?" : undefined}>{post?.published_at ? "Move to draft" : "Save draft"}</Submit></div>
    </ActionForm></section>
  </>;
}
