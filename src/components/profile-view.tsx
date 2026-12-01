import Link from "next/link";
import { ArrowDown, ArrowLeft, ArrowRight, ArrowUpRight, Clock3, Download, Grid3X3, MapPin, Pin } from "lucide-react";
import type { CSSProperties, ReactNode } from "react";
import { availability, brand, sectionNames, sections } from "@/lib/brand";
import { priceLabel, readableAccent } from "@/lib/domain";
import { contactHref, formKinds, profileActions, type PublicAction } from "@/lib/profile-view-data";
import type { PageData } from "@/lib/view-types";
import { Picture } from "./picture";
import { ContactLink, InquiryForm, Report, Share, Tracker, TrackingLink, type Target } from "./public-interactions";
import { Logo } from "./ui";

export function profileTheme(theme: string, accent: string, coverPosition = 50) {
  const colors = readableAccent(accent, theme === "dark");
  return { "--profile-accent": colors.accent, "--profile-on-accent": colors.foreground, "--profile-link": colors.link, "--cover-position": coverPosition + "%" } as CSSProperties;
}

export function getInitials(name: string) { return name.trim().split(/\s+/).slice(0,2).map((part) => Array.from(part)[0]).join("").toUpperCase(); }

function ProfileAction({ item, target, secondary = false, preview }: { item: PublicAction; target: Target; secondary?: boolean; preview: boolean }) {
  const className = "button " + (secondary ? "secondary" : "profile-primary");
  const content = <>{item.label} {item.href?.startsWith("#") ? <ArrowDown size={17} /> : <ArrowUpRight size={17} />}</>;
  if (preview) return <span className={className}>{content}</span>;
  if (item.kind) return <ContactLink target={target} kind={item.kind} className={className}>{content}</ContactLink>;
  if (item.href?.startsWith("#")) return <a href={item.href} className={className}>{content}</a>;
  return item.href ? <TrackingLink target={target} event="contact_click" href={item.href} external={item.external} className={className}>{content}</TrackingLink> : null;
}

function Section({ id, title, children }: { id: string; title: string; children: ReactNode }) {
  return <section className="profile-section" id={id}><h2>{title}</h2>{children}</section>;
}

export function ProfileView({ data, origin, preview = false, page = 1, tag = "" }: { data: PageData; origin: string; preview?: boolean; page?: number; tag?: string }) {
  const { profile, settings, category, contacts, socials, posts, tags, more, services, products } = data;
  const address = "/" + profile.username, fullUrl = origin + address;
  const target: Target = { profile: profile.id, target: profile.id, kind: "profile" };
  const types = formKinds(data);
  const { primary, secondary } = profileActions(data);
  const location = [profile.city, profile.country].filter(Boolean).join(", ");
  const visible: Record<string, boolean> = { work: posts.length > 0 || (!!tag && tags.length > 0), services: services.length > 0, products: products.length > 0, about: Boolean(profile.bio || location || category || profile.remote_available) };
  const labels = settings.section_labels && typeof settings.section_labels === "object" && !Array.isArray(settings.section_labels) ? settings.section_labels : {};
  const label = (name: keyof typeof sectionNames) => String(labels[name] || (name === "work" && category?.work_label) || sectionNames[name]);
  const order = [...new Set([...settings.section_order, ...sections])].filter((item): item is keyof typeof sectionNames =>
    sections.some((section) => section === item) && visible[item] && !settings.hidden_sections.includes(item));
  const postPath = (next: number, selected = tag) => address + "?" + new URLSearchParams({ ...(next > 1 ? { page: String(next) } : {}), ...(selected ? { tag: selected } : {}) }).toString() + "#work";
  return <div className={"profile-page theme-" + settings.theme + (preview ? " preview-profile" : "")} style={profileTheme(settings.theme, settings.accent, settings.cover_position)}>
    {!preview && <Tracker {...target} />}
    {!preview && <div className="profile-sitebar"><Logo compact /><Link href="/register" className="plain-link">Create your own page <ArrowUpRight size={15} /></Link></div>}
    <div className="profile-shell">
      <div className="profile-cover">{profile.cover_media_id ? <Picture id={profile.cover_media_id} alt="" width={1280} sizes="(max-width: 960px) 100vw, 960px" eager preview={preview} /> : <div className="cover-placeholder" aria-hidden="true"><span /><span /></div>}</div>
      <header className="profile-header">
        <div className="profile-avatar">{profile.avatar_media_id ? <Picture id={profile.avatar_media_id} alt="" width={320} sizes="110px" eager preview={preview} /> : <span aria-hidden="true">{getInitials(profile.display_name)}</span>}</div>
        <div className="profile-intro">
          <div className="profile-identity"><h1>{profile.display_name}</h1>{profile.title && <p className="profile-title">{profile.title}</p>}
            <div className="identity-meta">{location && <span><MapPin size={15} />{location}</span>}{profile.remote_available && <span>Available remotely</span>}
              <span><i className={"availability-dot " + profile.availability} />{availability[profile.availability as keyof typeof availability]}</span></div>
            {profile.bio && <p className="profile-bio">{profile.bio}</p>}
          </div>
          <div className="profile-actions">
            {primary && <ProfileAction item={primary} target={target} preview={preview} />}
            {secondary && secondary.label !== primary?.label && <ProfileAction item={secondary} target={target} preview={preview} secondary />}
            {!preview && <Share url={fullUrl} title={profile.display_name} target={target} />}
          </div>
        </div>
        {socials.length > 0 && <div className="profile-socials">{socials.map((social) => preview ? <span key={social.id}>{social.label}</span> :
          <TrackingLink target={target} event="social_click" href={social.url} external key={social.id}>{social.label} <ArrowUpRight size={13} /></TrackingLink>)}</div>}
      </header>
      {order.length > 0 && <nav className="profile-tabs" aria-label="Profile sections">{order.map((item) => <a key={item} href={"#" + item}>{item === "work" && <Grid3X3 size={15} />}{label(item)}</a>)}</nav>}
      {order.map((item) => {
        if (item === "work") return <Section id="work" key={item} title={label(item)}>
          {!preview && tags.length > 0 && <nav className="filter-chips" aria-label="Filter work"><Link href={address + "#work"} className={!tag ? "active" : ""} prefetch={false}>All</Link>{tags.map((filter) =>
            <Link prefetch={false} key={filter} className={tag === filter ? "active" : ""} href={postPath(1,filter)}>{filter}</Link>)}</nav>}
          {posts.length ? <div className={"profile-gallery layout-" + settings.gallery_layout}>{posts.map((post) => {
            const content = <><div className="gallery-image">
              {post.image ? <Picture id={post.image.media_id} alt={post.image.alt || post.title} preview={preview} /> : <div className="gallery-placeholder" />}
              {post.pinned && <span className="pinned" aria-label="Pinned post"><Pin size={15} fill="currentColor" /></span>}
            </div><div className="gallery-caption"><h3>{post.title}</h3>{post.tag && <small>{post.tag}</small>}{settings.gallery_layout === "list" && post.description && <p>{post.description}</p>}</div></>;
            return preview ? <div key={post.id} className="gallery-card">{content}</div> :
              <Link prefetch={false} key={post.id} className="gallery-card" href={address + "/p/" + post.slug}>{content}</Link>;
          })}</div> : <p className="small-muted">No posts match this filter.</p>}
          {!preview && (page > 1 || more) && <div className="pagination">{page > 1 && <Link href={postPath(page - 1)} className="button secondary"><ArrowLeft size={15} /> Previous</Link>}{more && <Link href={postPath(page + 1)} className="button secondary">Load more <ArrowRight size={15} /></Link>}</div>}
        </Section>;
        if (item === "services") return <Section id="services" key={item} title={label(item)}><div className="public-card-grid">{services.map((service) => {
          const content = <>{service.image && <div className="listing-image"><Picture id={service.image.media_id} alt={service.image.alt || service.name} preview={preview} /></div>}
            <div className="public-card-body"><h3>{service.name}</h3><div><strong>{priceLabel(service.price_minor,service.currency,service.price_type)}</strong>{service.duration_minutes && <span><Clock3 size={13} />{service.duration_minutes} min</span>}</div></div></>;
          return preview ? <article key={service.id} className="public-card">{content}</article> : <Link prefetch={false} key={service.id} className="public-card" href={address + "/s/" + service.slug}>{content}</Link>;
        })}</div></Section>;
        if (item === "products") return <Section id="products" key={item} title={label(item)}><div className="public-card-grid">{products.map((product) => {
          const content = <>{product.image && <div className="listing-image"><Picture id={product.image.media_id} alt={product.image.alt || product.name} preview={preview} /></div>}
            <div className="public-card-body"><h3>{product.name}</h3><div><strong>{priceLabel(product.price_minor,product.currency)}</strong><span>{product.availability.replaceAll("_"," ")}</span></div></div></>;
          return preview ? <article key={product.id} className="public-card">{content}</article> : <Link prefetch={false} key={product.id} className="public-card" href={address + "/products/" + product.slug}>{content}</Link>;
        })}</div></Section>;
        return <Section id="about" key={item} title={label(item)}><p className="profile-about">{profile.bio || [profile.title || category?.name,location].filter(Boolean).join(" · ")}</p></Section>;
      })}
      {types.length > 0 && !preview && <InquiryForm defer profileId={profile.id} displayName={profile.display_name} timezone={profile.timezone} options={types} services={services} products={products} />}
      {!preview && <footer className="profile-footer"><div className="profile-socials">
        {contacts.filter(({ enabled }) => enabled).map(({ id, kind, value }) => <TrackingLink key={id} target={target} event="contact_click" href={contactHref(kind,value)} external={["website","whatsapp"].includes(kind)}>{kind === "whatsapp" ? "WhatsApp" : kind[0].toUpperCase() + kind.slice(1)} <ArrowUpRight size={13} /></TrackingLink>)}
        <a href={"/api/qr/" + profile.username}><Download size={14} /> QR code</a>
      </div><div className="profile-footer-bottom"><Link href="/register">Made with {brand.name} <ArrowUpRight size={13} /></Link><Report target={target} /></div></footer>}
    </div>
  </div>;
}
