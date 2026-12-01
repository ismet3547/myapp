import { Faq, Pricing } from "@/components/marketing";
export const metadata = { title: "Pricing" };
export default function Page() {
  return <><section className="shell content-section marketing-subpage"><div className="section-heading"><h1>Your professional page, free.</h1><p>Publish your work and receive customer requests with the Free plan.</p></div><Pricing /></section>
    <section className="shell content-section faq-section"><div className="section-heading"><h2>Frequently asked questions</h2></div><Faq /></section></>;
}
