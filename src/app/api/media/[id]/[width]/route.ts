import { imageBucket, imageWidths, type ImageWidth } from "@/lib/brand";
import { uuid } from "@/lib/domain";
import { derivativePath } from "@/lib/media";
import { apiError } from "@/lib/request-security";
import { privilegedDb } from "@/lib/supabase/clients";

export async function GET(_request: Request, { params }: { params: Promise<{ id: string; width: string }> }) {
  const { id, width: rawWidth } = await params;
  const width = Number(rawWidth) as ImageWidth;
  if (!uuid.safeParse(id).success || !imageWidths.includes(width)) return apiError("Image unavailable.", 404);
  const admin = privilegedDb();
  const path = await admin.rpc("media_path", { p_id: id });
  if (path.error) return apiError("Image temporarily unavailable.", 503);
  if (!path.data) return apiError("Image unavailable.", 404);
  const asset = await admin.storage.from(imageBucket).download(derivativePath(path.data, width));
  if (asset.error) return apiError("Image temporarily unavailable.", 503);
  return new Response(asset.data, { headers: {
    "Content-Type": "image/webp", "Content-Length": String(asset.data.size),
    "Cache-Control": "private, no-store", "X-Content-Type-Options": "nosniff",
  } });
}
