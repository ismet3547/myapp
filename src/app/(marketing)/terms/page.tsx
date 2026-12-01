import { supportEmail } from "@/lib/server-config";
export const metadata = { title: "Terms of use" };
export default function Page() {
  return <article className="shell legal"><h1>Terms of use</h1><p>Effective November 30, 2026.</p>
    <h2>Your account and content</h2><p>Keep your account secure and publish only work you own or have permission to share. You retain ownership of your content and give MyApp permission to store and display it to provide the service.</p>
    <h2>Using public pages</h2><p>Use inquiry forms to contact professionals about their work. A booking becomes confirmed when the professional accepts it and supplies a confirmed time. Purchases made through external links are arranged with the seller.</p>
    <h2>Moderation and account controls</h2><p>MyApp may remove harmful, misleading, infringing, or abusive content and suspend the associated page. You may export your data or request account deletion from Settings.</p>
    <h2>Contact</h2><p>Send questions to <a href={"mailto:" + supportEmail()}>{supportEmail()}</a>.</p>
  </article>;
}
