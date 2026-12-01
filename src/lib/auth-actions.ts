"use server";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { after } from "next/server";
import { z } from "zod";
import { type ActionResult } from "@/lib/data";
import { sessionDb } from "@/lib/supabase/clients";
import { appOrigin, authSetupMessage } from "@/lib/server-config";
import { digest, safeEqual } from "@/lib/request-security";
import { sendWelcome } from "@/lib/jobs";

const credentials = z.object({ email: z.email().trim().toLowerCase().max(254), password: z.string().min(8, "Use at least eight characters.").max(128) });
const values = (form: FormData) => ({ email: form.get("email"), password: form.get("password") });

export async function register(_: ActionResult, form: FormData): Promise<ActionResult> {
  const setup = authSetupMessage();
  if (setup) return { error: setup };
  const input = credentials.safeParse(values(form));
  if (!input.success) return { error: "Enter a valid email and a password with at least eight characters." };
  const db = await sessionDb();
  const { data, error } = await db.auth.signUp({ ...input.data, options: { emailRedirectTo: appOrigin() + "/auth/callback" } });
  if (error) return { error: error.status === 429 ? "Please wait before requesting another email." : "We couldn’t register this account. Try again." };
  if (data.session) {
    const ownerId = data.session.user.id;
    after(() => sendWelcome(ownerId));
    redirect("/onboarding");
  }
  return { message: "Check your email for a confirmation link. Once you confirm, you can claim your page." };
}

export async function login(_: ActionResult, form: FormData): Promise<ActionResult> {
  const setup = authSetupMessage();
  if (setup) return { error: setup };
  const input = credentials.safeParse(values(form));
  if (!input.success) return { error: "Enter your email address and password." };
  const db = await sessionDb();
  const { error } = await db.auth.signInWithPassword(input.data);
  if (error) return { error: error.code === "email_not_confirmed" ? "Confirm your email before signing in." : "Sign-in failed. Check your details and try again." };
  redirect("/dashboard");
}

export async function forgotPassword(_: ActionResult, form: FormData): Promise<ActionResult> {
  const setup = authSetupMessage();
  if (setup) return { error: setup };
  const email = z.email().trim().safeParse(form.get("email"));
  if (!email.success) return { error: "Enter a valid email address." };
  const db = await sessionDb();
  const { error } = await db.auth.resetPasswordForEmail(email.data, { redirectTo: appOrigin() + "/auth/callback" });
  if (error && error.status !== 400) return { error: "We couldn’t request a reset link. Try again shortly." };
  return { message: "If the address belongs to an account, you’ll receive a password reset link." };
}

export async function resetPassword(_: ActionResult, form: FormData): Promise<ActionResult> {
  const setup = authSetupMessage();
  if (setup) return { error: setup };
  const input = z.string().min(8).max(128).safeParse(form.get("password"));
  if (!input.success) return { error: "Use at least eight characters." };
  const db = await sessionDb();
  const jar = await cookies();
  const proof = jar.get("myapp-recovery")?.value ?? "";
  const { data } = await db.auth.getClaims();
  const { sub, session_id } = data?.claims ?? {};
  const [until, mac] = proof.split(".");
  if (!sub || !session_id || !mac || Number(until) < Date.now() || !safeEqual(mac, digest("recover/" + sub + "/" + session_id + "/" + until))) {
    return { error: "This reset link has expired. Request a new one." };
  }
  const { error } = await db.auth.updateUser({ password: input.data });
  if (error) return { error: "We couldn’t update your password. Try another password or request a new link." };
  jar.delete("myapp-recovery");
  await db.auth.signOut({ scope: "others" });
  redirect("/dashboard");
}

export async function logout() {
  if (authSetupMessage()) redirect("/");
  const db = await sessionDb();
  const { error } = await db.auth.signOut();
  if (error) redirect("/dashboard/settings?signout=failed");
  redirect("/");
}
