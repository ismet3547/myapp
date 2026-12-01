import "server-only";
import { cache } from "react";
import { anonymousDb, sessionDb } from "./supabase/clients";
import { dataOrThrow, optionalData } from "./data";
import type { Tables } from "./database.types";
import { galleryPageSize } from "./brand";

const profileColumns = "id,username,display_name,title,bio,city,country,timezone,remote_available,availability,category_id,avatar_media_id,cover_media_id,published_at,created_at,updated_at";
type PublicProfile = Pick<Tables<"profiles">, "id" | "username" | "display_name" | "title" | "bio" | "city" | "country" | "timezone" | "remote_available" | "availability" | "category_id" | "avatar_media_id" | "cover_media_id" | "published_at" | "created_at" | "updated_at">;
type Db = ReturnType<typeof anonymousDb>;

export const publicProfile = cache(async (username: string) => {
  if (!/^[a-z0-9_-]{3,30}$/.test(username)) return null;
  const db = anonymousDb();
  return optionalData(await db.from("profiles").select(profileColumns).eq("username", username).maybeSingle());
});

export async function identity(db: Db, profile: PublicProfile, preview = false) {
  const categoryQuery = profile.category_id ? db.from("categories").select("*").eq("id", profile.category_id).maybeSingle()
    : Promise.resolve({ data: null, error: null });
  const contactQuery = db.from("profile_contacts").select("*").eq("profile_id", profile.id);
  const [category, settings, contacts, socials] = await Promise.all([
    categoryQuery,
    db.from("profile_settings").select("*").eq("profile_id", profile.id).single(),
    preview ? contactQuery : contactQuery.eq("enabled", true),
    db.from("social_links").select("*").eq("profile_id", profile.id).order("position"),
  ]);
  return { profile, category: optionalData(category), settings: dataOrThrow(settings), contacts: dataOrThrow(contacts), socials: dataOrThrow(socials) };
}

export type Identity = Awaited<ReturnType<typeof identity>>;

export async function gallery(db: Db, profileId: string, page = 1, tag = "") {
  const start = (page - 1) * galleryPageSize;
  const query = db.from("posts").select("*").eq("profile_id", profileId).not("published_at", "is", null)
    .is("removed_at", null).order("pinned", { ascending: false }).order("published_at", { ascending: false }).order("id").range(start, start + galleryPageSize);
  const [result, tagsResult] = await Promise.all([
    tag ? query.eq("tag", tag) : query,
    db.from("posts").select("tag").eq("profile_id", profileId).not("published_at", "is", null).is("removed_at", null).neq("tag", "").limit(300),
  ]);
  const posts = dataOrThrow(result), tags = [...new Set(dataOrThrow(tagsResult).map(({ tag }) => tag))].sort();
  const visible = posts.slice(0, galleryPageSize);
  const media = visible.length ? dataOrThrow(await db.from("post_media").select("*").in("post_id", visible.map(({ id }) => id)).eq("position", 0)) : [];
  const images = new Map(media.map((image) => [image.post_id, image]));
  return { posts: visible.map((post) => ({ ...post, image: images.get(post.id) })), tags, more: posts.length > galleryPageSize };
}

export async function listings(db: Db, profileId: string) {
  const [serviceResult, productResult] = await Promise.all([
    db.from("services").select("*").eq("profile_id", profileId).eq("active", true).is("removed_at", null).order("position").order("id").limit(100),
    db.from("products").select("*").eq("profile_id", profileId).not("published_at", "is", null).is("removed_at", null).order("position").order("id").limit(100),
  ]);
  const services = dataOrThrow(serviceResult), products = dataOrThrow(productResult);
  const [serviceImages, productImages] = await Promise.all([
    services.length ? db.from("service_media").select("*").in("service_id", services.map(({ id }) => id)) : Promise.resolve({ data: [], error: null }),
    products.length ? db.from("product_media").select("*").in("product_id", products.map(({ id }) => id)).eq("position", 0) : Promise.resolve({ data: [], error: null }),
  ]);
  const serviceImage = new Map(dataOrThrow(serviceImages).map((image) => [image.service_id, image]));
  const productImage = new Map(dataOrThrow(productImages).map((image) => [image.product_id, image]));
  return {
    services: services.map((entry) => ({ ...entry, image: serviceImage.get(entry.id) })),
    products: products.map((entry) => ({ ...entry, image: productImage.get(entry.id) })),
  };
}

export type Listings = Awaited<ReturnType<typeof listings>>;
export type Gallery = Awaited<ReturnType<typeof gallery>>;

export async function pageData(profile: PublicProfile, page = 1, tag = "", preview = false) {
  const db = preview ? await sessionDb() : anonymousDb();
  const [details, work, catalog] = await Promise.all([
    identity(db, profile, preview), gallery(db, profile.id, page, tag), listings(db, profile.id),
  ]);
  return { ...details, ...work, ...catalog };
}

export const publicPost = cache(async (profileId: string, slug: string) => {
  const db = anonymousDb();
  return optionalData(await db.from("posts").select("*").eq("profile_id", profileId).eq("slug", slug).maybeSingle());
});
export const publicService = cache(async (profileId: string, slug: string) => {
  const db = anonymousDb();
  return optionalData(await db.from("services").select("*").eq("profile_id", profileId).eq("slug", slug).maybeSingle());
});
export const publicProduct = cache(async (profileId: string, slug: string) => {
  const db = anonymousDb();
  return optionalData(await db.from("products").select("*").eq("profile_id", profileId).eq("slug", slug).maybeSingle());
});

export function pagination(value?: string) {
  return /^\d+$/.test(value ?? "") ? Math.min(1000, Math.max(1, Number(value))) : 1;
}
