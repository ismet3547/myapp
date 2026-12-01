import type { Metadata } from "next";
import Link from "next/link";
import { ArrowUpRight, LogOut } from "lucide-react";
import { Logo } from "@/components/ui";
import { DashboardNav } from "@/components/dashboard-nav";
import { dashboardContext } from "@/lib/data";
import { logout } from "@/lib/auth-actions";
import { getInitials } from "@/components/profile-view";

export const metadata: Metadata = { robots: { index: false, follow: false } };
export default async function Layout({ children }: { children: React.ReactNode }) {
  const { profile } = await dashboardContext();
  return <div className="dashboard-layout">
    <aside className="dashboard-sidebar">
      <div className="dash-logo"><Logo /></div>
      <DashboardNav />
      <div className="dash-account"><span className="dash-avatar">{getInitials(profile.display_name)}</span><div><strong>{profile.display_name}</strong><small>@{profile.username}</small></div>
        <form action={logout}><button className="icon-button" aria-label="Log out" title="Log out"><LogOut size={17} /></button></form></div>
    </aside>
    <div className="dashboard-main">
      <header className="dash-top"><div><span className="dash-mobile-brand"><Logo compact /></span><span className="workspace-label">Your workspace</span></div>
        {profile.published_at && !profile.suspended_at ? <Link className="button secondary" href={"/"+profile.username} prefetch={false}>View public page <ArrowUpRight size={15} /></Link> :
          <Link className="button secondary" href="/dashboard/profile/preview">Preview page <ArrowUpRight size={15} /></Link>}</header>
      <main className="dashboard-content" id="main">{children}</main>
    </div>
    <DashboardNav compact />
  </div>;
}
