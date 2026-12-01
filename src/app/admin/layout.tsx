import type { Metadata } from "next";
import Link from "next/link";
import { administrator } from "@/lib/data";
import { Logo } from "@/components/ui";
export const metadata:Metadata={title:"Administration",robots:{index:false,follow:false}};
export default async function Layout({children}:{children:React.ReactNode}) {
  await administrator();
  return <><header className="marketing-header"><div className="shell marketing-nav"><Logo/><Link href="/dashboard" className="button secondary">Workspace</Link></div></header>
    <main id="main" className="shell admin-main"><nav className="row-actions" aria-label="Administration">
      {[["","Overview"],["/users","Accounts"],["/profiles","Profiles"],["/reports","Reports"],["/categories","Categories"]].map(([url,label])=><Link key={url} className="button secondary" href={"/admin"+url}>{label}</Link>)}
    </nav>{children}</main></>;
}
