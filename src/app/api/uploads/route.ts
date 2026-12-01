import { NextResponse } from "next/server";
import { z } from "zod";
import { stagingBucket, uploadLimit } from "@/lib/brand";
import { apiError, readJson, sameOrigin } from "@/lib/request-security";
import { supabaseConfig } from "@/lib/server-config";
import { privilegedDb } from "@/lib/supabase/clients";
import { stagingPath, uploadOwner } from "@/lib/media";
import { mutationError } from "@/lib/data";

export async function POST(request: Request) {
  if (!sameOrigin(request)) return apiError("Request origin is invalid.", 403);
  const owner = await uploadOwner();
  if (!owner) return apiError("Sign in to upload an image.", 401);
  const info = z.object({ size: z.number().int().min(1).max(uploadLimit) }).safeParse(await readJson(request).catch(() => null));
  if (!info.success) return apiError("Choose an image under 10 MB.", 400);
  const db = privilegedDb();
  const created = await db.rpc("create_media", { p_owner: owner.userId, p_profile: owner.id, p_bytes: info.data.size });
  if (created.error) return apiError(mutationError(created.error).error ?? "Upload unavailable.", created.error.code === "P0001" ? 429 : 500);
  const row = await db.from("media").select("id,path").eq("profile_id", owner.id).eq("id", created.data.id).single();
  if (row.error) return apiError("Couldn’t prepare the upload.", 500);
  const path = stagingPath(row.data.path);
  const signed = await db.storage.from(stagingBucket).createSignedUploadUrl(path, { upsert: false });
  if (signed.error) {
    console.error("Signing image upload failed", signed.error.name);
    return apiError("Couldn’t prepare the upload.", 503);
  }
  const { url, key } = supabaseConfig();
  const storage = process.env.SUPABASE_STORAGE_URL || url.replace(/\.supabase\.co\/?$/, ".storage.supabase.co");
  return NextResponse.json({ id: row.data.id, path, bucket: stagingBucket, token: signed.data.token,
    endpoint: storage.replace(/\/$/, "") + "/storage/v1/upload/resumable/sign", key }, { headers: { "Cache-Control": "no-store" } });
}
