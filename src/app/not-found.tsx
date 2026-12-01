import Link from "next/link";
import { Logo } from "@/components/ui";
export default function NotFound() {
  return <main id="main" className="shell error-screen"><Logo /><p className="eyebrow">404</p><h1>This page is unavailable.</h1><p>Check the address or return to MyApp.</p><Link className="button primary" href="/">Go to MyApp</Link></main>;
}
