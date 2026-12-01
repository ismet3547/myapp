import { cookies } from "next/headers";
import { NextResponse, after } from "next/server";
import { sessionDb } from "@/lib/supabase/clients";
import { appOrigin } from "@/lib/server-config";
import { digest } from "@/lib/request-security";
import { safeNext } from "@/lib/domain";
import { sendWelcome } from "@/lib/jobs";

export async function GET(request: Request) {
  const params = new URL(request.url).searchParams;
  const token = params.get("token_hash"), code = params.get("code"), type = params.get("type");
  const redirectTo = (path: string) => NextResponse.redirect(new URL(path, appOrigin()), { headers: { "Cache-Control": "no-store" } });
  const db = await sessionDb();
  if (token && (type === "email" || type === "recovery")) {
    const { error } = await db.auth.verifyOtp({ token_hash: token, type });
    if (error) return redirectTo("/login?callback=expired");
  } else if (code) {
    const { error } = await db.auth.exchangeCodeForSession(code);
    if (error) return redirectTo("/login?callback=expired");
  } else return redirectTo("/login?callback=expired");

  const { data } = await db.auth.getClaims();
  const { sub, session_id } = data?.claims ?? {};
  if (!sub || !session_id) return redirectTo("/login?callback=expired");
  if (type === "recovery" && token) {
    const jar = await cookies(), until = Date.now() + 10 * 60_000;
    jar.set("myapp-recovery", until + "." + digest("recover/" + sub + "/" + session_id + "/" + until), {
      httpOnly: true, sameSite: "lax", secure: appOrigin().startsWith("https:"), path: "/", maxAge: 600,
    });
    return redirectTo("/reset-password");
  }
  after(() => sendWelcome(sub));
  return redirectTo(safeNext(params.get("next")));
}
