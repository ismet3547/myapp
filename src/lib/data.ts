import "server-only";
import { cache } from "react";
import { notFound, redirect } from "next/navigation";
import { sessionDb, privilegedDb } from "./supabase/clients";
import { configuredSupabase } from "./server-config";
import type { Database, Tables } from "./database.types";

export type Profile = Tables<"profiles">;
export type Settings = Tables<"profile_settings">;
export type Category = Tables<"categories">;
export type ActionResult = { error?: string; message?: string };
export type Action = (state: ActionResult, form: FormData) => Promise<ActionResult>;

export function optionalData<T>({ data, error }: { data: T; error: { message: string; code?: string } | null }): T {
  if (error) {
    console.error("Database request failed", error.code || "unknown");
    throw new Error("The database request could not be completed.");
  }
  return data;
}

export function dataOrThrow<T>(result: { data: T; error: { message: string; code?: string } | null }): NonNullable<T> {
  const data = optionalData(result);
  if (data == null) throw new Error("The database response was empty.");
  return data;
}

export function mutationError(error: { code?: string; message: string }): ActionResult {
  switch (error.code) {
    case "23505": return { error: "That name or request is already in use. Try again." };
    case "23P01": return { error: "That time overlaps another confirmed appointment. Choose a different time." };
    case "23503": return { error: "A linked item is unavailable." };
    case "23514": return { error: error.message.includes("constraint") ? "Check the entered values and try again." : error.message };
    case "P0001": case "P0002": return { error: error.message };
    default:
      console.error("Database mutation failed", error.code || "unknown");
      return { error: "We couldn’t save those changes. Try again." };
  }
}

export const signedIn = cache(async () => {
  if (!configuredSupabase()) redirect("/login");
  const db = await sessionDb();
  const { data, error } = await db.auth.getClaims();
  if (error || !data?.claims?.sub) redirect("/login");
  return { db, userId: data.claims.sub };
});

export const accountContext = cache(async () => {
  const identity = await signedIn();
  const profile = optionalData(await identity.db.from("profiles").select("*").eq("owner_id", identity.userId).maybeSingle());
  return { ...identity, profile };
});

export const ownerContext = cache(async () => {
  const context = await accountContext();
  if (!context.profile) redirect("/onboarding");
  return { ...context, profile: context.profile };
});

export const dashboardContext = cache(async () => {
  const context = await ownerContext();
  if (!context.profile.onboarded_at) redirect("/onboarding");
  return context;
});

export const administrator = cache(async () => {
  const { db } = await signedIn();
  const { data: { user }, error } = await db.auth.getUser();
  if (error || !user || !dataOrThrow(await privilegedDb().rpc("is_admin", { p_actor: user.id }))) notFound();
  return { admin: privilegedDb(), userId: user.id };
});

export type MutationArgs<Name extends keyof Database["public"]["Functions"]> = Database["public"]["Functions"][Name]["Args"];
