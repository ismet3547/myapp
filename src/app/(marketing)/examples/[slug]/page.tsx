import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ArrowUpRight } from "lucide-react";
import { demos, ProfileMockup } from "@/components/marketing";
export const metadata = { title: "Demonstration profile", robots: { index: false, follow: false } };
export function generateStaticParams() { return demos.map(({ slug }) => ({ slug })); }
export default async function Page({ params }: { params: Promise<{ slug: string }> }) {
  const slug = (await params).slug;
  const example = demos.find((item) => item.slug === slug);
  if (!example) notFound();
  return <section className="shell content-section example-detail"><Link className="plain-link arrow-link" href="/examples"><ArrowLeft size={17} /> All examples</Link>
    <div className="example-detail-grid"><div><p className="eyebrow">Demonstration profile</p><h1>{example.name}</h1><p>{example.bio}</p><Link className="button primary" href="/register">Make your own page <ArrowUpRight size={17} /></Link></div><ProfileMockup demo={example} /></div>
  </section>;
}
