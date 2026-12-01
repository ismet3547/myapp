"use server";

import { randomUUID } from "node:crypto";
import { z } from "zod";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { dashboardContext, mutationError, type ActionResult } from "./data";
import { currencySchema, httpsUrl, priceToMinor, slugBase, uuid } from "./domain";
import { checked, getText, imagesSchema, jsonField, message } from "./form-utils";
import { privilegedDb } from "./supabase/clients";

const optionalId = z.union([z.literal(""),uuid]);
const editing = (form: FormData) => optionalId.safeParse(getText(form,"id"));

function freshSlug(value: string) { return slugBase(value) + "-" + randomUUID().slice(0,6); }

export async function savePost(_: ActionResult, form: FormData): Promise<ActionResult> {
  const values = z.object({
    title: z.string().min(1,"Enter a title.").max(120), description: z.string().max(3000),
    kind: z.enum(["update","project","result"]), tag: z.string().max(36), location: z.string().max(100),
    service_id: optionalId, product_id: optionalId, action: z.enum(["default","booking","quote","product","contact"]),
    pinned: z.boolean(), images: imagesSchema,
  }).safeParse({
    title: getText(form,"title"), description: getText(form,"description"), kind: getText(form,"kind"),
    tag: getText(form,"tag"), location: getText(form,"location"), service_id: getText(form,"service_id"), product_id: getText(form,"product_id"),
    action: getText(form,"action"), pinned: checked(form,"pinned"), images: jsonField(form,"images"),
  });
  const id = editing(form);
  if (!id.success) return { error: "Post unavailable." };
  if (!values.success) return { error: message(values.error.issues) };
  const publish = form.get("intent") === "publish";
  if (publish && !values.data.images.length) return { error: "Add a photo before publishing." };
  const { profile, userId } = await dashboardContext();
  const result = await privilegedDb().rpc("save_post", {
    p_owner: userId, p_profile: profile.id, p_id: id.data || (null as unknown as string),
    p_data: { ...values.data, slug: freshSlug(values.data.title), publish, service_id: values.data.service_id || null, product_id: values.data.product_id || null },
  });
  if (result.error) return mutationError(result.error);
  revalidatePath("/" + profile.username);
  revalidatePath("/dashboard");
  revalidatePath("/dashboard/content");
  redirect("/dashboard/content?saved=" + (publish ? "published" : "draft"));
}

export async function managePost(_: ActionResult, form: FormData): Promise<ActionResult> {
  const id = uuid.safeParse(form.get("id"));
  const action = z.enum(["delete","unpublish","pin"]).safeParse(form.get("intent"));
  if (!id.success || !action.success) return { error: "Post action unavailable." };
  const { profile, userId } = await dashboardContext();
  const result = await privilegedDb().rpc("manage_post", { p_owner: userId, p_profile: profile.id, p_id: id.data, p_action: action.data });
  if (result.error) return mutationError(result.error);
  revalidatePath("/" + profile.username);
  revalidatePath("/dashboard/content");
  return { message: action.data === "delete" ? "Post deleted." : "Post updated." };
}

const basics = z.object({
  name: z.string().min(1,"Enter a listing name.").max(100), description: z.string().max(3000),
  currency: currencySchema, position: z.number().int().min(0).max(10000), publish: z.boolean(), images: imagesSchema,
});

export async function saveListing(kind: "service" | "product", _: ActionResult, form: FormData): Promise<ActionResult> {
  const id = editing(form);
  if (!id.success) return { error: "Listing unavailable." };
  const base = basics.safeParse({
    name: getText(form,"name"), description: getText(form,"description"), currency: getText(form,"currency"),
    position: Number(getText(form,"position")), publish: checked(form,"publish"), images: jsonField(form,"images"),
  });
  if (!base.success) return { error: message(base.error.issues) };
  let fields;
  const price = priceToMinor(getText(form,"price"),base.data.currency);
  if (kind === "service") {
    const service = z.object({
      price_type: z.enum(["fixed","starting","quote","free"]), delivery: z.enum(["in_person","online","both"]),
      duration_minutes: z.number().int().min(5).max(1440).nullable(), availability: z.string().max(120),
    }).safeParse({ price_type: getText(form,"price_type"), delivery: getText(form,"delivery"),
      duration_minutes: getText(form,"duration_minutes") ? Number(getText(form,"duration_minutes")) : null, availability: getText(form,"availability") });
    if (!service.success) return { error: message(service.error.issues) };
    const priced = ["fixed","starting"].includes(service.data.price_type);
    if (priced && price === null) return { error: "Enter a valid price in the selected currency." };
    if (base.data.images.length > 1) return { error: "A service can have one cover image." };
    fields = { ...service.data, price_minor: priced ? price : null };
  } else {
    const product = z.object({ external_url: z.union([z.literal(""),httpsUrl]), availability: z.enum(["available","made_to_order","sold_out"]) })
      .safeParse({ external_url: getText(form,"external_url"), availability: getText(form,"availability") });
    if (!product.success) return { error: message(product.error.issues) };
    if (price === null) return { error: "Enter a valid price in the selected currency." };
    fields = { ...product.data, price_minor: price, external_url: product.data.external_url || null };
  }
  const { profile, userId } = await dashboardContext();
  const result = await privilegedDb().rpc("save_catalog", {
    p_owner: userId, p_profile: profile.id, p_id: id.data || (null as unknown as string), p_kind: kind,
    p_data: { ...base.data, ...fields, slug: freshSlug(base.data.name) },
  });
  if (result.error) return mutationError(result.error);
  const path = "/dashboard/" + kind + "s";
  revalidatePath(path);
  revalidatePath("/" + profile.username);
  redirect(path + "?saved=1");
}

export async function deleteListing(kind: "service" | "product", _: ActionResult, form: FormData): Promise<ActionResult> {
  const id = uuid.safeParse(form.get("id"));
  if (!id.success) return { error: "Listing unavailable." };
  const { profile, userId } = await dashboardContext();
  const result = await privilegedDb().rpc("delete_catalog", { p_owner: userId, p_profile: profile.id, p_id: id.data, p_kind: kind });
  if (result.error) return mutationError(result.error);
  revalidatePath("/dashboard/" + kind + "s");
  revalidatePath("/" + profile.username);
  return { message: "Listing deleted." };
}
