import { NextResponse } from "next/server";
import { uuid } from "@/lib/domain";
import { apiError, sameOrigin } from "@/lib/request-security";
import { privilegedDb } from "@/lib/supabase/clients";
import { derivativePath, InvalidImage, sanitizeImage, stagingPath, uploadOwner } from "@/lib/media";
import { imageBucket, stagingBucket } from "@/lib/brand";

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  if (!sameOrigin(request)) return apiError("Request origin is invalid.", 403);
  const owner = await uploadOwner();
  if (!owner) return apiError("Sign in to finish the upload.", 401);
  const id = uuid.safeParse((await params).id);
  if (!id.success) return apiError("Image unavailable.", 404);

  const admin = privilegedDb();
  const row = await admin.from("media").select("*").eq("id", id.data).eq("profile_id", owner.id).maybeSingle();
  if (row.error) return apiError("Couldn’t verify the upload.", 503);
  if (!row.data || row.data.status === "rejected") return apiError("Image unavailable.", 404);
  if (row.data.status === "ready") return NextResponse.json({ id: row.data.id });

  const lease = await admin.from("media").update({ status: "processing" }).eq("id", id.data).eq("profile_id", owner.id)
    .or("status.eq.pending,and(status.eq.processing,updated_at.lt." + new Date(Date.now() - 300_000).toISOString() + ")").select("id,updated_at").maybeSingle();
  if (lease.error) return apiError("Couldn’t prepare the image.", 503);
  if (!lease.data) return apiError("This image is still processing. Try again shortly.", 409);
  const setStatus = () => admin.from("media").update({ status: "pending" }).eq("id", id.data).eq("updated_at", lease.data!.updated_at);
  try {
    const incoming = await admin.storage.from(stagingBucket).download(stagingPath(row.data.path));
    if (incoming.error) throw new Error("Staged image unavailable");
    if (incoming.data.size !== row.data.bytes) throw new InvalidImage("The file size changed. Select the original image again.");
    const output = await sanitizeImage(Buffer.from(await incoming.data.arrayBuffer()));
    for (const item of output) {
      const result = await admin.storage.from(imageBucket).upload(derivativePath(row.data.path, item.width), item.data, {
        contentType: "image/webp", cacheControl: "0", upsert: true,
      });
      if (result.error) throw new Error("Image storage unavailable");
    }
    const dimensions = output.at(-1)!.info;
    const finished = await admin.from("media").update({ status: "ready", width: dimensions.width, height: dimensions.height, finalized_at: new Date().toISOString() })
      .eq("id", id.data).eq("updated_at", lease.data.updated_at).select("id").maybeSingle();
    if (finished.error || !finished.data) throw new Error("Image finalization failed");
    return NextResponse.json({ id: id.data }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    const result = error instanceof InvalidImage
      ? await admin.from("media").update({ status: "rejected" }).eq("id", id.data).eq("updated_at", lease.data.updated_at)
      : await setStatus();
    if (result.error) console.error("Could not record image processing state", result.error.code);
    if (error instanceof InvalidImage) return apiError(error.message, 415);
    console.error("Could not process image");
    return apiError("Image processing failed. Try uploading again.", 503);
  }
}
