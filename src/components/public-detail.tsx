import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import Link from "next/link";
import { ArrowLeft, ArrowUpRight, Clock3, MapPin } from "lucide-react";
import { publicProfile, publicPost, publicService, publicProduct, identity, gallery, listings } from "@/lib/public-data";
import { anonymousDb } from "@/lib/supabase/clients";
import { appOrigin } from "@/lib/server-config";
import { imageSrc } from "@/lib/brand";
import { priceLabel } from "@/lib/domain";
import { dataOrThrow } from "@/lib/data";
import { formKinds } from "@/lib/profile-view-data";
import type { InquiryKind } from "@/lib/inquiry-schema";
import { profileTheme } from "./profile-view";
import { ContactLink, InquiryForm, Report, Share, Tracker, TrackingLink, type Target } from "./public-interactions";
import { PhotoGallery } from "./photo-gallery";
import { Picture } from "./picture";
import { Logo } from "./ui";

export type DetailProps = { params: Promise<{ username: string; slug: string }> };
type Kind = "post" | "service" | "product";
const segment = { post: "p", service: "s", product: "products" };

async function getDetail(kind: Kind, params: DetailProps["params"]) {
  await connection();
  const { username, slug } = await params;
  const profile = await publicProfile(username);
  if (!profile) return null;
  const db = anonymousDb();
  const path = "/" + username + "/" + segment[kind] + "/" + slug;
  if (kind === "post") {
    const entry = await publicPost(profile.id, slug);
    if (!entry) return null;
    const images = dataOrThrow(await db.from("post_media").select("media_id,alt").eq("post_id",entry.id).order("position"));
    return { profile, path, kind, entry, title: entry.title, images };
  }
  if (kind === "service") {
    const entry = await publicService(profile.id, slug);
    if (!entry) return null;
    const images = dataOrThrow(await db.from("service_media").select("media_id,alt").eq("service_id",entry.id));
    return { profile, path, kind, entry, title: entry.name, images };
  }
  const entry = await publicProduct(profile.id, slug);
  if (!entry) return null;
  const images = dataOrThrow(await db.from("product_media").select("media_id,alt").eq("product_id",entry.id).order("position"));
  return { profile, path, kind, entry, title: entry.name, images };
}

export async function detailMetadata(kind: Kind, params: DetailProps["params"]): Promise<Metadata> {
  const detail = await getDetail(kind, params);
  if (!detail) return { title: "Content unavailable", robots: { index: false, follow: false } };
  const title = detail.title + " by " + detail.profile.display_name;
  const description = (detail.entry.description || detail.title + " by " + detail.profile.display_name).slice(0,165);
  const url = appOrigin() + detail.path;
  const images = detail.images[0] ? [imageSrc(detail.images[0].media_id,1280)] : undefined;
  return { title, description, alternates: { canonical: url }, openGraph: { type: kind === "post" ? "article" : "website", title, description, url, images },
    twitter: { card: "summary_large_image", title, description, images } };
}

export async function PublicDetail({ kind, params }: DetailProps & { kind: Kind }) {
  const detail = await getDetail(kind, params);
  if (!detail) notFound();
  const db = anonymousDb();
  const { profile, entry, images, title, path } = detail;
  const [person, catalog, related] = await Promise.all([identity(db,profile),listings(db,profile.id),kind === "post" ? gallery(db,profile.id) : null]);
  const { settings } = person;
  const options = formKinds({ ...person, ...catalog });
  const serviceId = detail.kind === "service" ? detail.entry.id : detail.kind === "post" ? detail.entry.service_id || undefined : undefined;
  const productId = detail.kind === "product" ? detail.entry.id : detail.kind === "post" ? detail.entry.product_id || undefined : undefined;
  const service = catalog.services.find(({id}) => id===serviceId);
  const product = catalog.products.find(({id}) => id===productId);
  const action = detail.kind === "post" ? detail.entry.action as InquiryKind : undefined;
  const preferred: InquiryKind | undefined = (service && options.includes("booking") && (detail.kind === "service" || !action || String(action) === "default")) ? "booking"
    : (product && options.includes("product") && (detail.kind === "product" || !action || String(action) === "default")) ? "product"
    : action && options.includes(action) ? action : options[0];
  const target: Target = { profile: profile.id, target: entry.id, kind };
  const profileHref = "/" + profile.username;
  const htmlType = kind === "post" ? "CreativeWork" : kind === "service" ? "Service" : "Product";
  const schema = { "@context": "https://schema.org", "@type": htmlType, name: title, description: entry.description, url: appOrigin() + path,
    ...(images[0] ? { image: appOrigin() + imageSrc(images[0].media_id,1280) } : {}) };
  return <main id="main" className={"profile-page theme-" + settings.theme} style={profileTheme(settings.theme,settings.accent)}>
    <Tracker {...target} /><script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(schema).replaceAll("<","\\u003c") }} />
    <div className="profile-sitebar"><Logo compact /><Link href="/register" className="plain-link">Create your own page <ArrowUpRight size={15} /></Link></div>
    <div className="profile-shell detail-shell">
      <Link href={profileHref} className="inline-link detail-back"><ArrowLeft size={17} /> {profile.display_name}</Link>
      <div className="detail-top"><div>
        <p className="eyebrow">{detail.kind === "post" ? [detail.entry.kind, detail.entry.tag].filter(Boolean).join(" · ") : detail.kind}</p>
        <h1>{title}</h1>
        <div className="identity-meta">
          {detail.kind === "post" && detail.entry.published_at && <span>{new Intl.DateTimeFormat("en",{dateStyle:"long",timeZone:profile.timezone}).format(new Date(detail.entry.published_at))}</span>}
          {detail.kind === "post" && detail.entry.location && <span><MapPin size={15} />{detail.entry.location}</span>}
          {detail.kind === "service" && <><span>{priceLabel(detail.entry.price_minor,detail.entry.currency,detail.entry.price_type)}</span>{detail.entry.duration_minutes && <span><Clock3 size={15} />{detail.entry.duration_minutes} min</span>}<span>{detail.entry.delivery.replaceAll("_"," ")}</span></>}
          {detail.kind === "product" && <><span>{priceLabel(detail.entry.price_minor,detail.entry.currency)}</span><span>{detail.entry.availability.replaceAll("_"," ")}</span></>}
        </div>
      </div><Share url={appOrigin()+path} title={title} /></div>
      {images.length > 0 && <PhotoGallery items={images.map(({media_id,alt}) => ({id:media_id,alt:alt || title}))} />}
      <div className="detail-copy">
        {entry.description && <p>{entry.description}</p>}
        {detail.kind === "service" && detail.entry.availability && <p>{detail.entry.availability}</p>}
        {detail.kind === "post" && <div className="linked-items">{service && <Link href={profileHref + "/s/" + service.slug} className="inline-link">{service.name} <ArrowUpRight size={16}/></Link>}{product && <Link href={profileHref + "/products/" + product.slug} className="inline-link">{product.name} <ArrowUpRight size={16}/></Link>}</div>}
        <div className="form-actions">
          {preferred && <ContactLink className="button profile-primary" target={target} kind={preferred}>{preferred==="booking" ? "Request a booking" : preferred==="product" ? "Inquire about this product" : preferred==="quote" ? "Request a quote" : detail.kind==="post" ? "Ask about this work" : "Get in touch"} <ArrowUpRight size={17} /></ContactLink>}
          {detail.kind === "product" && detail.entry.external_url && detail.entry.availability !== "sold_out" && <TrackingLink target={target} event="external_shop_click" href={detail.entry.external_url} external className="button secondary">Open shop <ArrowUpRight size={17} /></TrackingLink>}
        </div>
      </div>
      {preferred && <InquiryForm profileId={profile.id} displayName={profile.display_name} timezone={profile.timezone} options={options} initialKind={preferred}
        services={catalog.services} products={catalog.products} serviceId={service?.id} productId={product?.id} postId={detail.kind === "post" ? entry.id : undefined} />}
      {related?.posts.some((post) => post.id !== entry.id) && <section className="profile-section"><h2>More from {profile.display_name}</h2>
        <div className="profile-gallery">{related.posts.filter((post) => post.id !== entry.id).slice(0,3).map((post) => <Link key={post.id} href={profileHref + "/p/" + post.slug} className="gallery-card" prefetch={false}><div className="gallery-image">{post.image && <Picture id={post.image.media_id} alt={post.image.alt || post.title}/>}</div><div className="gallery-caption"><h3>{post.title}</h3></div></Link>)}</div></section>}
      <footer className="profile-footer"><Report target={target} /></footer>
    </div>
  </main>;
}
