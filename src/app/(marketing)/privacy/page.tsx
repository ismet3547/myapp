import { supportEmail } from "@/lib/server-config";
export const metadata = { title: "Privacy policy" };
export default function Page() {
  return <article className="shell legal"><h1>Privacy policy</h1><p>Effective November 30, 2026.</p>
    <h2>Accounts and public content</h2><p>MyApp uses your email to manage your account. The profile, published work, and contact methods you enable are visible on your public page.</p>
    <h2>Contact and booking requests</h2><p>When you submit an inquiry, MyApp stores the details you enter and shares them with the professional so they can respond. We use an email provider for account messages and booking notifications.</p>
    <h2>Usage data</h2><p>We measure page views and actions using a short-lived first-party session identifier. We keep usage events for up to 90 days. Reports help authorized moderators review public content.</p>
    <h2>Your choices</h2><p>Account holders can export and delete account data in Settings. Contact <a href={"mailto:" + supportEmail()}>{supportEmail()}</a> about your personal information.</p>
  </article>;
}
