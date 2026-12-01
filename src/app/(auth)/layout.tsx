import type { Metadata } from "next";
import Link from "next/link";
import { Logo } from "@/components/ui";
import { brand } from "@/lib/brand";

export const metadata: Metadata = { robots: { index: false, follow: false } };
export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return <div className="auth-layout">
    <header className="auth-nav"><Logo /><Link href="/examples" className="plain-link">Explore examples</Link></header>
    <main id="main" className="auth-main">{children}</main>
    <footer className="auth-footer"><span>{brand.tagline}</span><Link href="/privacy">Privacy</Link><Link href="/terms">Terms</Link></footer>
  </div>;
}
