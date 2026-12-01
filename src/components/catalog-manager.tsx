import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ArrowUpRight, Plus } from "lucide-react";
import { dashboardContext, dataOrThrow } from "@/lib/data";
import { currencies, priceInput, priceLabel, uuid } from "@/lib/domain";
import { deleteListing, saveListing } from "@/lib/content-actions";
import { imageLimit } from "@/lib/brand";
import { ActionForm, Submit } from "./action-form";
import { Field, PageHeading, Empty } from "./ui";
import { ImageUploader } from "./image-uploader";
import type { Tables } from "@/lib/database.types";

type Filters = { new?: string; edit?: string; saved?: string };
export async function CatalogManager({ kind, searchParams }: { kind: "service" | "product"; searchParams: Promise<Filters> }) {
  const { db, profile } = await dashboardContext();
  const filters = await searchParams, isService = kind==="service", path = "/dashboard/"+kind+"s";
  const plural = isService ? "Services" : "Products";
  const rows = isService ? dataOrThrow(await db.from("services").select("*").eq("profile_id",profile.id).order("position").order("id"))
    : dataOrThrow(await db.from("products").select("*").eq("profile_id",profile.id).order("position").order("id"));
  const editId = filters.edit, entry = editId && uuid.safeParse(editId).success ? rows.find((row)=>row.id===editId && !row.removed_at) : undefined;
  if (editId && !entry) notFound();
  if (entry || filters.new==="1") {
    const service = isService ? entry as Tables<"services"> | undefined : undefined;
    const product = isService ? undefined : entry as Tables<"products"> | undefined;
    const imageRows = entry ? isService ? dataOrThrow(await db.from("service_media").select("media_id,alt").eq("service_id",entry.id))
      : dataOrThrow(await db.from("product_media").select("media_id,alt").eq("product_id",entry.id).order("position")) : [];
    return <><Link href={path} className="inline-link editor-back"><ArrowLeft size={16}/> {plural}</Link>
      <PageHeading title={(entry ? "Edit " : "Add a ")+kind}>{isService ? "Give visitors the information they need to request a booking." : "Showcase a product or link to an external shop."}</PageHeading>
      <section className="panel form-panel"><ActionForm action={saveListing.bind(null,kind)}>
        {entry && <input type="hidden" name="id" value={entry.id} />}
        <Field label={isService ? "Service name" : "Product name"}><input name="name" defaultValue={entry?.name} required maxLength={100} /></Field>
        <Field label="Description"><textarea name="description" defaultValue={entry?.description} maxLength={3000} /></Field>
        <ImageUploader label={isService?"Service cover":"Product photos"} name="images" initial={imageRows.map((row)=>({id:row.media_id,alt:row.alt}))} max={isService?1:imageLimit} altText />
        <div className="form-grid">
          {isService && <Field label="Price type"><select name="price_type" defaultValue={service?.price_type ?? "quote"}><option value="quote">Custom quote</option><option value="fixed">Fixed price</option><option value="starting">Starting from</option><option value="free">Free</option></select></Field>}
          <Field label="Price" hint={isService?"Required for fixed or starting prices.":"Enter the amount in the selected currency."}><input name="price" inputMode="decimal" defaultValue={priceInput(entry?.price_minor??null,entry?.currency??"USD")} placeholder="0.00" required={!isService}/></Field>
          <Field label="Currency"><select name="currency" defaultValue={entry?.currency??"USD"}>{currencies.map((code)=><option key={code} value={code}>{code}</option>)}</select></Field>
          {isService ? <>
            <Field label="Duration (minutes)" hint="Defaults to 60 minutes when confirming bookings."><input type="number" name="duration_minutes" min={5} max={1440} defaultValue={service?.duration_minutes??""}/></Field>
            <Field label="Delivery method"><select name="delivery" defaultValue={service?.delivery??"in_person"}><option value="in_person">In person</option><option value="online">Online</option><option value="both">Both</option></select></Field>
            <Field label="Availability note"><input name="availability" defaultValue={service?.availability} maxLength={120} placeholder="Weekdays by appointment" /></Field>
          </> : <>
            <Field label="Availability"><select name="availability" defaultValue={product?.availability??"available"}><option value="available">Available</option><option value="made_to_order">Made to order</option><option value="sold_out">Sold out</option></select></Field>
            <Field label="External purchase URL"><input type="url" name="external_url" maxLength={400} defaultValue={product?.external_url??""} placeholder="https://…" /></Field>
          </>}
          <Field label="Display order"><input type="number" name="position" min={0} max={10000} defaultValue={entry?.position??0} /></Field>
        </div>
        <label className="check-field"><input type="checkbox" name="publish" defaultChecked={service?.active ?? Boolean(product?.published_at)} />{isService?"Active on your public page":"Publish on your public page"}</label>
        <Submit>{isService?"Save service":"Save product"}</Submit>
      </ActionForm></section></>;
  }
  return <><PageHeading title={plural} action={<Link className="button primary" href={path+"?new=1"}><Plus size={17}/> Add {kind}</Link>}>{isService?"Manage the services people can request from your page.":"Manage product listings, inquiries, and shop links."}</PageHeading>
    {filters.saved && <p className="form-success" role="status">{isService?"Service saved.":"Product saved."}</p>}
    {!rows.length ? <Empty title={"Add your first "+kind} action={<Link href={path+"?new=1"} className="button secondary">Add {kind}</Link>}>
      {isService?"Tell people what you offer and let them request a booking.":"Share what you make and let visitors inquire about it."}</Empty> :
      <section className="panel listing-list">{rows.map((item)=>{
        const visible = "active" in item ? item.active : Boolean(item.published_at);
        const publicPath = "/"+profile.username+"/"+(isService?"s":"products")+"/"+item.slug;
        return <article key={item.id}><div><h2>{item.name}</h2><p className="small-muted">{priceLabel(item.price_minor,item.currency,"price_type" in item ? item.price_type : "fixed")} · {item.removed_at?"Removed by moderation":visible?"Public":isService?"Inactive":"Draft"}</p></div>
          <div className="row-actions">{visible && profile.published_at && !profile.suspended_at && !item.removed_at && <Link href={publicPath} className="button small" prefetch={false}>View <ArrowUpRight size={14}/></Link>}
            {!item.removed_at && <Link href={path+"?edit="+item.id} className="button secondary">Edit</Link>}
            <ActionForm className="inline-action" action={deleteListing.bind(null,kind)}><input type="hidden" name="id" value={item.id}/><Submit variant="small" confirm={"Delete this "+kind+" permanently?"}>Delete</Submit></ActionForm>
          </div></article>;
      })}</section>}
  </>;
}
