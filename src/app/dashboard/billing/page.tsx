import { brand } from "@/lib/brand";
import { dashboardContext, dataOrThrow } from "@/lib/data";
import { PageHeading } from "@/components/ui";
export const metadata={title:"Plan and billing"};
export default async function Page() {
  const {db,profile}=await dashboardContext();
  const entitlements=dataOrThrow(await db.from("entitlements").select("plan").eq("profile_id",profile.id).single());
  return <><PageHeading title="Plan and billing">Your current publishing limits and beta pricing.</PageHeading><div className="pricing-grid">
    <section className="panel detail-panel"><h2>{entitlements.plan==="pro"?"Pro":"Free"} plan</h2><p>One professional page, booking requests, standard themes, and analytics.</p>
      <p className="small-muted">{entitlements.plan==="pro"?"300 published posts, 50 services, 100 products":"30 published posts, five services, ten products"}</p></section>
    <section className="panel detail-panel"><h2>Pro · Proposed</h2><p>{"$"+brand.proPrice} per month</p><p className="small-muted">Checkout is unavailable during the beta.</p></section></div></>;
}
