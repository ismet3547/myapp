import { actionLabels } from "./brand";
import type { PageData } from "./view-types";
import type { InquiryKind } from "./inquiry-schema";

export type PublicAction = { label: string; kind?: InquiryKind; href?: string; external?: boolean };

export function contactHref(kind: string, value: string) {
  if (kind === "phone") return "tel:" + value;
  if (kind === "email") return "mailto:" + value;
  if (kind === "whatsapp") return "https://wa.me/" + value.replace(/\D/g, "");
  return value;
}

export function formKinds(data: Pick<PageData,"settings"|"services"|"products">) {
  const { settings, services, products } = data;
  const enabled: InquiryKind[] = [];
  if (settings.contact_enabled) enabled.push("contact");
  if (settings.booking_enabled && services.length) enabled.push("booking");
  if (settings.quote_enabled) enabled.push("quote");
  if (settings.product_inquiries_enabled && products.length) enabled.push("product");
  return enabled;
}

export function pickAction(data: PageData, choice: string): PublicAction | null {
  const { category, settings, contacts, products } = data;
  const requested = choice === "default" ? category?.default_action || "contact" : choice;
  const enabled = formKinds(data);
  const defaultLabel = choice === "default" ? category?.cta_label : "";
  const label = defaultLabel || actionLabels[requested as keyof typeof actionLabels];
  if (!label) return null;
  if (requested === "products") return products.length && !settings.hidden_sections.includes("products") ? { label, href: "#products" } : null;
  if (enabled.includes(requested as InquiryKind)) return { label, kind: requested as InquiryKind };
  const link = contacts.find((entry) => entry.kind === requested && entry.enabled);
  return link ? { label, href: contactHref(link.kind,link.value), external: link.kind === "website" || link.kind === "whatsapp" } : null;
}

export function profileActions(data: PageData) {
  const selected = pickAction(data, data.settings.primary_action) || pickAction(data, "contact") || pickAction(data, "quote") || pickAction(data, "products");
  return { primary: selected && { ...selected, label: data.settings.primary_label || selected.label }, secondary: pickAction(data, data.settings.secondary_action) };
}
