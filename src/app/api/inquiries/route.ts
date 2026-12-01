import { NextResponse, after } from "next/server";
import { inquirySchema } from "@/lib/inquiry-schema";
import { uuid } from "@/lib/domain";
import { apiError, digest, rateAllowed, readJson, sameOrigin } from "@/lib/request-security";
import { privilegedDb } from "@/lib/supabase/clients";
import { mutationError } from "@/lib/data";
import { runJobs } from "@/lib/jobs";

export async function POST(request: Request) {
  if (!sameOrigin(request)) return apiError("Request origin is invalid.", 403);
  const key = uuid.safeParse(request.headers.get("idempotency-key"));
  if (!key.success) return apiError("Missing submission key. Refresh the page and try again.", 400);
  const incoming = inquirySchema.safeParse(await readJson(request).catch(() => null));
  if (!incoming.success) return apiError(incoming.error.issues[0].message, 422);
  const values = incoming.data;
  const payload = {
    kind: values.kind, name: values.name, email: values.email, phone: values.phone || null, message: values.message,
    post_id: values.post_id || null, product_id: values.kind === "product" ? values.product_id || null : null,
    service_id: values.kind === "booking" ? values.service_id || null : null,
    preferred_date: values.kind === "booking" ? values.preferred_date || null : null,
    preferred_time: values.kind === "booking" ? values.preferred_time || null : null,
  };
  try {
    if (!await rateAllowed(request, "inquiry", 12, 600)) return apiError("Too many requests. Try again in a few minutes.", 429, { "Retry-After": "600" });
    const result = await privilegedDb().rpc("submit_inquiry", {
      p_profile: values.profile_id, p_key: key.data, p_hash: digest(JSON.stringify(payload)), p_data: payload,
    });
    if (result.error) {
      const status = { "23505": 409, "23514": 422, P0002: 404 }[result.error.code] ?? 503;
      return apiError(mutationError(result.error).error ?? "Couldn’t save your request.", status);
    }
    after(async () => { try { await runJobs(5); } catch { console.error("Inquiry notification processing failed"); } });
    return NextResponse.json({ receipt: result.data }, { status: 201, headers: { "Cache-Control": "no-store" } });
  } catch {
    return apiError("Couldn’t save your request. Please try again.", 503);
  }
}
