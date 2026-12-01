import { Faq, Features, FinalCta, Steps } from "@/components/marketing";
export const metadata = { title: "Features" };
export default function Page() {
  return <><section className="shell content-section marketing-subpage"><div className="section-heading"><h1>Make your work easy to find.</h1><p>Publish your portfolio, offer services, and give customers a way to reach you.</p></div><Features /></section>
    <section className="section-band"><div className="shell content-section"><div className="section-heading"><h2>How it works</h2></div><Steps /></div></section>
    <section className="shell content-section faq-section"><div className="section-heading"><h2>Frequently asked questions</h2></div><Faq /></section><FinalCta /></>;
}
