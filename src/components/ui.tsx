import Link from "next/link";
import { Asterisk, ArrowUpRight } from "lucide-react";
import type { ReactNode } from "react";
import { brand } from "@/lib/brand";

export function Logo({ compact = false }: { compact?: boolean }) {
  return <Link href="/" className="brand" aria-label={brand.name + " home"}>
    <span className="brand-mark" aria-hidden="true"><Asterisk size={21} strokeWidth={3} /></span>
    {!compact && <span>{brand.name}</span>}
  </Link>;
}

export function Empty({ title, children, action }: { title: string; children: ReactNode; action?: ReactNode }) {
  return <section className="empty-state"><h2>{title}</h2><p>{children}</p>{action}</section>;
}

export function PageHeading({ title, children, action }: { title: string; children?: ReactNode; action?: ReactNode }) {
  return <div className="page-heading"><div><h1>{title}</h1>{children && <p>{children}</p>}</div>{action}</div>;
}

export function External({ href, children }: { href: string; children: ReactNode }) {
  return <a href={href} target="_blank" rel="noopener noreferrer" className="inline-link">{children}<ArrowUpRight size={15} aria-hidden="true" /></a>;
}

export function Field({ label, children, hint }: { label: string; children: ReactNode; hint?: string }) {
  return <label className="field"><span>{label}</span>{children}{hint && <small>{hint}</small>}</label>;
}

export function Skeleton() {
  return <div className="skeleton-wrap" role="status" aria-label="Loading"><div className="skeleton skeleton-line" /><div className="skeleton skeleton-panel" /><div className="skeleton skeleton-panel" /></div>;
}
