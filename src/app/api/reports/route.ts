import { z } from "zod";
import { NextResponse } from "next/server";
import { apiError, rateAllowed, readJson, sameOrigin } from "@/lib/request-security";
import { privilegedDb } from "@/lib/supabase/clients";
import { uuid } from "@/lib/domain";

const schema = z.object({
  profile: uuid, target: uuid, type: z.enum(["profile","post","service","product"]),
  reason: z.enum(["spam","impersonation","inappropriate","copyright","fraud","other"]), detail: z.string().trim().max(800),
});

export async function POST(request: Request) {
  if (!sameOrigin(request)) return apiError("Request origin is invalid.", 403);
  const parsed = schema.safeParse(await readJson(request).catch(() => null));
  if (!parsed.success) return apiError("Choose a report reason and check the details.", 422);
  const { profile, target, type, reason, detail } = parsed.data;
  try {
    if (!await rateAllowed(request, "report", 6, 900)) return apiError("Too many reports. Try again later.", 429, { "Retry-After": "900" });
    const { data, error } = await privilegedDb().rpc("add_report", { p_profile: profile, p_target: target, p_type: type, p_reason: reason, p_detail: detail });
    if (error) return apiError(error.code === "P0002" ? "Content unavailable." : "Couldn’t save your report.", error.code === "P0002" ? 404 : 503);
    return NextResponse.json({ receipt: data }, { status: 201 });
  } catch { return apiError("Reporting is temporarily unavailable.", 503); }
}
