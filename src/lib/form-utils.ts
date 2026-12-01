import { z } from "zod";
import { imageLimit, availability, contactKinds, actions, sections } from "./brand";
import { httpsUrl, phoneSchema, timeZoneSchema, uuid } from "./domain";

export const getText = (form: FormData, key: string) => String(form.get(key) ?? "").trim();
export const checked = (form: FormData, key: string) => form.get(key) === "on";
export function jsonField(form: FormData, key: string): unknown {
  try { return JSON.parse(String(form.get(key) || "[]")); } catch { return null; }
}
export function message(issues: { message: string }[]) { return issues[0]?.message ?? "Check the entered values."; }

export const imagesSchema = z.array(z.object({ id: uuid, alt: z.string().trim().max(180) })).max(imageLimit).refine((entries) =>
  entries.length === new Set(entries.map((item) => item.id)).size, "Each photo can be used once.");

export const profileFields = z.object({
  display_name: z.string().trim().min(1, "Enter a display name.").max(80),
  title: z.string().trim().max(120), bio: z.string().trim().max(600),
  city: z.string().trim().max(80), country: z.string().trim().max(80),
  timezone: timeZoneSchema, remote_available: z.boolean(),
  availability: z.enum(Object.keys(availability) as ["accepting", "appointment", "unavailable", "commissions"]),
});
const contact = z.object({ kind: z.enum(contactKinds), value: z.string().max(400), enabled: z.boolean() }).superRefine((entry, ctx) => {
  const valid = entry.kind === "email" ? z.email().safeParse(entry.value)
    : entry.kind === "website" ? httpsUrl.safeParse(entry.value) : phoneSchema.safeParse(entry.value);
  if (!valid.success) ctx.addIssue({ code: "custom", message: "Enter a valid " + entry.kind + " value. Use HTTPS for websites and international phone numbers.", path: ["value"] });
});
export const contactsSchema = z.array(contact).max(4);
export const socialsSchema = z.array(z.object({ label: z.string().trim().min(1, "Name each social link.").max(24), url: httpsUrl })).max(6);
export const appearanceSchema = z.object({
  theme: z.enum(["minimal","dark","editorial"]), accent: z.string().regex(/^#[0-9a-fA-F]{6}$/),
  gallery_layout: z.enum(["grid","list"]), cover_position: z.number().int().min(0).max(100),
  section_order: z.array(z.enum(sections)).length(4).refine((order) => new Set(order).size === 4, "Choose each section once."),
  hidden_sections: z.array(z.enum(sections)).max(4), section_labels: z.record(z.enum(sections), z.string().max(24)),
  primary_action: z.enum(["default", ...actions]), secondary_action: z.enum(["none", ...actions]),
  primary_label: z.string().trim().max(50),
});
