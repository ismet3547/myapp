"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { accountContext, ownerContext, mutationError, type ActionResult } from "./data";
import { privilegedDb } from "./supabase/clients";
import { usernameSchema, timeZoneSchema, uuid } from "./domain";
import { contactKinds, sections } from "./brand";
import { appearanceSchema, checked, contactsSchema, getText, imagesSchema, jsonField, message, profileFields, socialsSchema } from "./form-utils";
import type { Json } from "./database.types";

export async function claim(_: ActionResult, form: FormData): Promise<ActionResult> {
  const { userId, profile } = await accountContext();
  if (profile) redirect("/onboarding");
  const data = z.object({ username: usernameSchema, name: z.string().trim().min(1, "Enter a display name.").max(80), timezone: timeZoneSchema }).safeParse({
    username: getText(form,"username"), name: getText(form,"display_name"), timezone: getText(form,"timezone") || "UTC",
  });
  if (!data.success) return { error: message(data.error.issues) };
  const { error } = await privilegedDb().rpc("claim_profile", { p_owner: userId, p_username: data.data.username, p_name: data.data.name, p_timezone: data.data.timezone });
  if (error?.code === "23505") return { error: "That username is already claimed. Try a different one." };
  if (error) return mutationError(error);
  redirect("/onboarding");
}

async function save(changes: Json) {
  const { profile, userId } = await ownerContext();
  const { error } = await privilegedDb().rpc("save_profile", { p_owner: userId, p_profile: profile.id, p_data: changes });
  if (error) return mutationError(error);
  revalidatePath("/dashboard", "layout");
  revalidatePath("/" + profile.username);
  revalidatePath("/onboarding");
  return { message: "Changes saved." };
}

function withProfileFields(form: FormData) {
  return profileFields.safeParse({
    display_name: getText(form,"display_name"), title: getText(form,"title"), bio: getText(form,"bio"), city: getText(form,"city"),
    country: getText(form,"country"), timezone: getText(form,"timezone") || "UTC", remote_available: checked(form,"remote_available"),
    availability: getText(form,"availability") || "accepting",
  });
}

function contactFields(form: FormData) {
  return contactsSchema.safeParse(contactKinds.map((kind) => ({
    kind, value: getText(form, "contact_" + kind), enabled: checked(form, "enable_" + kind),
  })).filter((item) => item.value || item.enabled));
}

function contactSettings(form: FormData) {
  return { booking_enabled: checked(form,"booking_enabled"), quote_enabled: checked(form,"quote_enabled"),
    contact_enabled: checked(form,"contact_enabled"), product_inquiries_enabled: checked(form,"product_inquiries_enabled") };
}

function profileImages(form: FormData) {
  return z.object({ avatar: imagesSchema.max(1), cover: imagesSchema.max(1) }).safeParse({
    avatar: jsonField(form,"avatar"), cover: jsonField(form,"cover"),
  });
}

export async function onboarding(_: ActionResult, form: FormData): Promise<ActionResult> {
  const { profile } = await ownerContext();
  const step = profile.onboarding_step;
  let changes: Json;
  if (step === 2) {
    const category = uuid.safeParse(form.get("category_id"));
    if (!category.success) return { error: "Choose a category." };
    changes = { category_id: category.data, step: 3 };
  } else if (step === 3) {
    const fields = withProfileFields(form), images = profileImages(form);
    if (!fields.success) return { error: message(fields.error.issues) };
    if (!images.success) return { error: message(images.error.issues) };
    changes = { ...fields.data, avatar_media_id: images.data.avatar[0]?.id ?? null, cover_media_id: images.data.cover[0]?.id ?? null, step: 4 };
  } else if (step === 4) {
    const contacts = contactFields(form);
    if (!contacts.success) return { error: message(contacts.error.issues) };
    changes = { contacts: contacts.data, settings: contactSettings(form), step: 5 };
  } else {
    changes = { publish: form.get("intent") === "publish" };
  }
  const result = await save(changes);
  if (result.error) return result;
  redirect(step === 5 ? "/dashboard" : "/onboarding");
}

export async function updateProfile(_: ActionResult, form: FormData): Promise<ActionResult> {
  const fields = withProfileFields(form), images = profileImages(form), contacts = contactFields(form);
  const socials = socialsSchema.safeParse(Array.from({ length: 6 }, (_, index) => ({
    label: getText(form,"social_label_" + index), url: getText(form,"social_url_" + index),
  })).filter((item) => item.label || item.url));
  const category = uuid.safeParse(form.get("category_id"));
  if (!fields.success) return { error: message(fields.error.issues) };
  if (!images.success) return { error: message(images.error.issues) };
  if (!contacts.success) return { error: message(contacts.error.issues) };
  if (!socials.success) return { error: message(socials.error.issues) };
  if (!category.success) return { error: "Choose a category." };
  return save({ ...fields.data, category_id: category.data,
    avatar_media_id: images.data.avatar[0]?.id ?? null, cover_media_id: images.data.cover[0]?.id ?? null,
    contacts: contacts.data, socials: socials.data, settings: contactSettings(form) });
}

export async function togglePublication(_: ActionResult, form: FormData): Promise<ActionResult> {
  return save({ publish: form.get("publish") === "yes" });
}

export async function saveAppearance(_: ActionResult, form: FormData): Promise<ActionResult> {
  const data = appearanceSchema.safeParse({
    theme: getText(form,"theme"), accent: getText(form,"accent"), gallery_layout: getText(form,"gallery_layout"),
    cover_position: Number(form.get("cover_position")), section_order: jsonField(form,"section_order"),
    hidden_sections: sections.filter((item) => checked(form,"hide_" + item)),
    section_labels: Object.fromEntries(sections.map((item) => [item, getText(form,"label_" + item)])),
    primary_action: getText(form,"primary_action"), secondary_action: getText(form,"secondary_action"), primary_label: getText(form,"primary_label"),
  });
  if (!data.success) return { error: message(data.error.issues) };
  return save({ settings: data.data });
}
