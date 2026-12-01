import Image from "next/image";
import Link from "next/link";
import { ArrowRight, ArrowUpRight, Camera, Clock3, ExternalLink, Globe2, Grid3X3, ImageIcon, Layers3, Link2, Mail, MapPin, Palette, Send, Share2 } from "lucide-react";
import { Logo } from "@/components/ui";
import { brand } from "@/lib/brand";
import { supportEmail } from "@/lib/server-config";

export const demos = [
  { slug: "maya-ellis", name: "Maya Ellis", title: "Editorial photographer", kind: "Photography", location: "Portland, Oregon", cover: "cover", action: "Book a shoot", bio: "Quiet moments, wide-open places, and the people who make them feel like home.", images: ["cover", "desert", "field"] },
  { slug: "northline-ink", name: "Northline Ink", title: "Fine-line tattoo artist", kind: "Tattoo", location: "Minneapolis, Minnesota", cover: "tattoo", action: "Request a tattoo", bio: "Illustrative blackwork and deliberate lines. Custom pieces made one at a time.", images: ["tattoo"] },
  { slug: "studio-form", name: "Studio Form", title: "Independent designer", kind: "Design", location: "Austin, Texas", cover: "design", action: "Request a quote", bio: "Considered spaces and visual identities for people building something of their own.", images: ["design", "stone"] },
  { slug: "elliot-homes", name: "Elliot Homes", title: "Real estate agent", kind: "Real estate", location: "Scottsdale, Arizona", cover: "property", action: "Schedule a viewing", bio: "Thoughtful homes and local guidance for your next move.", images: ["property", "design"] },
] as const;

export function MarketingHeader() {
  return <header className="marketing-header"><div className="shell marketing-nav">
    <Logo />
    <nav aria-label="Marketing" className="marketing-links"><Link href="/features">Features</Link><Link href="/examples">Examples</Link><Link href="/pricing">Pricing</Link></nav>
    <div className="marketing-actions"><Link href="/login" className="login-link">Log in</Link><Link href="/register" className="button primary">Get started <ArrowUpRight size={15} /></Link></div>
  </div></header>;
}

export function MarketingFooter() {
  return <footer className="marketing-footer"><div className="shell footer-content">
    <div><Logo /><p>{brand.tagline}</p></div>
    <nav aria-label="Footer"><Link href="/features">Features</Link><Link href="/examples">Examples</Link><Link href="/pricing">Pricing</Link><Link href="/terms">Terms</Link><Link href="/privacy">Privacy</Link><a href={"mailto:" + supportEmail()}>Support</a></nav>
    <small>© {new Date().getFullYear()} {brand.name}</small>
  </div></footer>;
}

type Demo = typeof demos[number];

export function ProfileMockup({ demo = demos[0], hero = false }: { demo?: Demo; hero?: boolean }) {
  return <div className={"preview-plate" + (hero ? " hero-plate" : "")}>
    <div className="preview-window">
      <div className="preview-toolbar"><span className="window-dots" aria-hidden="true"><i /><i /><i /></span><span><Globe2 size={12} /> myapp.com/{demo.slug.replaceAll("-", "")}</span><Link aria-label="Open example profile" href={"/examples/" + demo.slug}><ExternalLink size={15} /></Link></div>
      <div className="preview-cover">
        <Image src={"/demo/" + demo.cover + ".webp"} fill priority={hero} sizes="(max-width: 760px) 90vw, 550px" alt="" unoptimized />
        <span className="example-label">Demo profile</span>
      </div>
      <div className="preview-bio">
        <div className="preview-avatar">{demo.slug === "maya-ellis" ? <Image src="/demo/portrait.webp" width={65} height={65} alt="" unoptimized /> : <span>{demo.name.split(" ").map((part) => part[0]).join("")}</span>}</div>
        <div className="preview-title"><h2>{demo.name}</h2><p>{demo.title}</p></div>
        {hero && <Link className="button primary demo-action" href={"/examples/" + demo.slug}>{demo.action}<ArrowUpRight size={13} /></Link>}
      </div>
      <div className="preview-location"><MapPin size={13} />{demo.location}<span className="preview-open"><i /> Accepting new clients</span></div>
      <div className="preview-tabs"><span className="selected"><Grid3X3 size={13} /> Portfolio</span><span>Services</span><span>About</span><Share2 size={15} className="preview-share" /></div>
      <div className="preview-gallery">{demo.images.map((image) => <div key={image}><Image src={"/demo/" + image + ".webp"} fill sizes="(max-width: 760px) 28vw, 175px" alt="" unoptimized /></div>)}</div>
    </div>
  </div>;
}

export function Examples({ limit = 4 }: { limit?: number }) {
  return <div className="example-grid">{demos.slice(0, limit).map((demo) => <Link key={demo.slug} className="example-card" href={"/examples/" + demo.slug}>
    <div className="example-img"><Image src={"/demo/" + demo.cover + ".webp"} fill sizes="(max-width: 650px) 50vw, 280px" alt="" unoptimized /></div>
    <div className="example-card-body"><div><p>{demo.kind} · Demo</p><h3>{demo.name}</h3></div><ArrowUpRight size={19} /></div>
  </Link>)}</div>;
}

const featureContent = [
  { icon: ImageIcon, title: "A portfolio that stays current", description: "Post projects, results, and updates from your phone. Pin the work you want people to see first." },
  { icon: Send, title: "A clear way to get in touch", description: "Give visitors a direct path to ask for a quote, inquire about a product, or request a booking." },
  { icon: Layers3, title: "Everything you offer in one place", description: "Create service listings and a product showcase that sit alongside your work." },
  { icon: Palette, title: "A page that feels like yours", description: "Choose a theme, set an accent color, and arrange your sections around what you do." },
  { icon: Mail, title: "An inbox for new opportunities", description: "See bookings, quotes, and customer questions together. Add notes and track each request." },
  { icon: Camera, title: "See what draws interest", description: "Measure visits, popular posts, contact clicks, and the requests you actually receive." },
];

export function Features() {
  return <div className="feature-grid">{featureContent.map(({ icon: Icon, title, description }) => <article className="benefit" key={title}><span className="feature-icon"><Icon size={23} strokeWidth={1.6} /></span><h3>{title}</h3><p>{description}</p></article>)}</div>;
}

export function Steps() {
  return <div className="steps-grid">
    <article><Link2 /><h3>Claim your link</h3><p>Pick a username and add the essentials about what you do.</p></article>
    <article><ImageIcon /><h3>Put your work up</h3><p>Publish photos, list your services, or share the products you make.</p></article>
    <article><Clock3 /><h3>Start getting inquiries</h3><p>Share your page wherever people find you and manage requests in one inbox.</p></article>
  </div>;
}

export function Pricing() {
  return <div className="pricing-grid">
    <article className="price-card"><h3>Free</h3><p className="price-amount">$0<span> / month</span></p><p>Start with a public page and everything you need to receive inquiries.</p>
      <ul><li>One professional page</li><li>30 published posts</li><li>Five services and ten products</li><li>Booking requests, themes, and basic analytics</li></ul>
      <Link className="button primary" href="/register">Get started <ArrowRight size={17} /></Link>
    </article>
    <article className="price-card proposed-price"><h3>Pro <span>Planned</span></h3><p className="price-amount">{"$" + brand.proPrice}<span> / month proposed</span></p><p>Designed for professionals with larger portfolios and growing businesses.</p>
      <ul><li>Higher publishing limits</li><li>Premium themes</li><li>More analytics</li><li>Option to remove MyApp branding</li></ul>
      <p className="small-muted">Pro checkout is unavailable during the beta.</p>
    </article>
  </div>;
}

export function Faq() {
  const items = [
    ["Do my visitors need a MyApp account?", "No. Your page, posts, and listings are available at your public link. Visitors can send inquiries without signing up."],
    ["Is a booking request a confirmed appointment?", "A booking request starts a conversation. The appointment is confirmed when you accept and set the date and time."],
    ["Can I sell products?", "You can showcase products, receive product inquiries, and provide a link to your own checkout or shop."],
    ["Can I update my page after publishing?", "Yes. Edit your profile, change its appearance, and publish or hide content whenever you need to."],
    ["Can I start without a full portfolio?", "Yes. Claim your link and publish a basic profile. Add photos, services, and products as you go."],
  ];
  return <div className="faq-list">{items.map(([question, answer]) => <details key={question}><summary>{question}</summary><p>{answer}</p></details>)}</div>;
}

export function FinalCta() {
  return <section className="shell final-cta"><span className="eyebrow">Make it yours</span><h2>Give your work a home.</h2><Link className="button primary" href="/register">Claim your page <ArrowUpRight size={18} /></Link></section>;
}
