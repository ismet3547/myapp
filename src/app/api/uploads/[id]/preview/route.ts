import { NextResponse } from "next/server";
import { imageBucket } from "@/lib/brand";
import { uuid } from "@/lib/domain";
import { derivativePath, uploadOwner } from "@/lib/media";
import { apiError } from "@/lib/request-security";
import { privilegedDb } from "@/lib/supabase/clients";

export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const owner = await uploadOwner();
  const id = uuid.safeParse((await params).id);
  if (!owner || !id.success) return apiError("Image unavailable.", 404);
  const admin = privilegedDb();
  const row = await admin.from("media").select("path").eq("id", id.data).eq("profile_id", owner.id).eq("status", "ready").maybeSingle();
  if (row.error) return apiError("Image temporarily unavailable.", 503);
  if (!row.data) return apiError("Image unavailable.", 404);
  const download = new URL(request.url).searchParams.get("download") === "1";
  const result = await admin.storage.from(imageBucket).createSignedUrl(derivativePath(row.data.path, download ? 1920 : 640), 45, { download: download ? id.data + ".webp" : false });
  if (result.error) return apiError("Image temporarily unavailable.", 503);
  return NextResponse.redirect(result.data.signedUrl, { headers: { "Cache-Control": "private, no-store" } });
}
