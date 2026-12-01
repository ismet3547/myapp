import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { ProfileView } from "@/components/profile-view";
import { dashboardContext } from "@/lib/data";
import { pageData } from "@/lib/public-data";
import { appOrigin } from "@/lib/server-config";
export const metadata = { title: "Page preview" };
export default async function Page() {
  const { profile } = await dashboardContext();
  return <><Link href="/dashboard/profile" className="inline-link"><ArrowLeft size={17} /> Back to My page</Link>
    <p className="preview-notice">Private preview · Visitor forms and analytics are inactive here.</p>
    <ProfileView data={await pageData(profile,1,"",true)} origin={appOrigin()} preview /></>;
}
