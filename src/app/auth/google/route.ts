import { NextResponse } from "next/server";
import { sessionDb } from "@/lib/supabase/clients";
import { appOrigin, googleEnabled } from "@/lib/server-config";

export async function GET() {
  if (!googleEnabled()) return NextResponse.redirect(new URL("/login?callback=unavailable", appOrigin()));
  const db = await sessionDb();
  const { data, error } = await db.auth.signInWithOAuth({ provider: "google", options: { redirectTo: appOrigin() + "/auth/callback" } });
  if (error || !data.url) return NextResponse.redirect(new URL("/login?callback=unavailable", appOrigin()));
  return NextResponse.redirect(data.url);
}
