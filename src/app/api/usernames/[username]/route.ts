import { NextResponse } from "next/server";
import { usernameSchema } from "@/lib/domain";
import { apiError, rateAllowed } from "@/lib/request-security";
import { privilegedDb } from "@/lib/supabase/clients";

export async function GET(request: Request, { params }: { params: Promise<{ username: string }> }) {
  const name = usernameSchema.safeParse((await params).username);
  if (!name.success) return apiError(name.error.issues[0].message, 400);
  try {
    if (!await rateAllowed(request, "username", 80, 60)) return apiError("Too many checks. Try again shortly.", 429, { "Retry-After": "60" });
    const { data, error } = await privilegedDb().rpc("username_available", { p_username: name.data });
    if (error) throw new Error("Username query failed");
    return NextResponse.json({ available: data === true }, { headers: { "Cache-Control": "no-store" } });
  } catch {
    return apiError("Username check is temporarily unavailable.", 503);
  }
}
