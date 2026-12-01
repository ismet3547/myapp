import Link from "next/link";
import { ArrowRight, ArrowUpRight } from "lucide-react";
import { Examples, Faq, Features, FinalCta, Pricing, ProfileMockup, Steps } from "@/components/marketing";
import { UsernameCheck } from "@/components/username-check";
import { brand } from "@/lib/brand";
import { appOrigin } from "@/lib/server-config";

export default function Home() {
  return <>
    <section className="shell home-hero">
      <div className="hero-copy">
        <p className="eyebrow"><i className="accent-dot" />{brand.tagline}</p>
        <h1><span>Everything you do.</span> <em>One beautiful page.</em></h1>
        <p className="hero-description">{brand.description}</p>
        <div className="hero-actions"><Link href="/register" className="button primary">Claim your page <ArrowUpRight size={18} /></Link><Link href="/examples" className="button quiet">Explore examples <ArrowRight size={17} /></Link></div>
        <UsernameCheck domain={new URL(appOrigin()).hostname.replace(/^(localhost|127\.0\.0\.1)$/, "myapp.com")} />
      </div>
      <ProfileMockup hero />
    </section>
    <section className="shell content-section"><div className="section-heading split-heading"><div><p className="eyebrow">See what’s possible</p><h2>Different work. <em>One link.</em></h2></div><Link href="/examples" className="plain-link arrow-link">Explore all examples <ArrowRight size={18} /></Link></div><Examples /></section>
    <section className="section-band"><div className="shell content-section"><div className="section-heading"><p className="eyebrow">How it works</p><h2>From your first post to your next client.</h2></div><Steps /></div></section>
    <section id="features" className="shell content-section"><div className="section-heading"><p className="eyebrow">Features</p><h2>Show your work. <em>Get to work.</em></h2></div><Features /></section>
    <section id="pricing" className="section-band"><div className="shell content-section"><div className="section-heading"><p className="eyebrow">Pricing</p><h2>Start with Free.</h2></div><Pricing /></div></section>
    <section className="shell content-section faq-section"><div className="section-heading"><p className="eyebrow">Frequently asked questions</p><h2>Good to know.</h2></div><Faq /></section>
    <FinalCta />
  </>;
}
