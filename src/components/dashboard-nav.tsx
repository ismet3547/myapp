"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ChartNoAxesColumnIncreasing, CircleUserRound, Grid2X2, House, Inbox, ImageIcon, Package, Palette, Plus, Settings, BriefcaseBusiness, UserRound } from "lucide-react";

const desktop = [
  ["/dashboard","Overview",House], ["/dashboard/profile","My page",CircleUserRound], ["/dashboard/content","Content",ImageIcon],
  ["/dashboard/services","Services",BriefcaseBusiness], ["/dashboard/products","Products",Package], ["/dashboard/inbox","Inbox",Inbox],
  ["/dashboard/analytics","Analytics",ChartNoAxesColumnIncreasing], ["/dashboard/appearance","Appearance",Palette], ["/dashboard/settings","Settings",Settings],
] as const;
const mobile = [
  ["/dashboard","Home",House], ["/dashboard/content","Content",Grid2X2], ["/dashboard/content/new","Create",Plus], ["/dashboard/inbox","Inbox",Inbox], ["/dashboard/profile","Profile",UserRound],
] as const;

export function DashboardNav({ compact = false }: { compact?: boolean }) {
  const path = usePathname();
  const create = path === "/dashboard/content/new";
  return <nav aria-label={compact ? "Mobile dashboard" : "Dashboard"} className={compact ? "mobile-dash-nav" : "dashboard-nav"}>
    {(compact ? mobile : desktop).map(([href,label,Icon]) => {
      const active = href === "/dashboard" ? path === href : (path === href || path.startsWith(href + "/")) && !(compact && href === "/dashboard/content" && create);
      return <Link key={href} href={href} className={active ? "nav-active" : ""} aria-current={active ? "page" : undefined}>
        <Icon size={18} strokeWidth={1.75} /><span>{label}</span>
      </Link>;
    })}
  </nav>;
}
