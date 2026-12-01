import "server-only";
import sharp from "sharp";
import { imageBucket, imageWidths, stagingBucket, uploadLimit } from "./brand";
import { privilegedDb, sessionDb } from "./supabase/clients";

export class InvalidImage extends Error {}

export async function sanitizeImage(input: Buffer) {
  if (input.length === 0 || input.length > uploadLimit) throw new InvalidImage("Choose an image under 10 MB.");
  try {
    const original = sharp(input, { failOn: "error", limitInputPixels: 60_000_000 });
    const meta = await original.metadata();
    const accepted = meta.format === "jpeg" || meta.format === "png" || meta.format === "webp"
      || (meta.format === "heif" && meta.compression === "av1");
    if (!accepted || !meta.width || !meta.height || (meta.pages ?? 1) > 1) throw new InvalidImage();
    const output = [];
    for (const width of imageWidths) {
      let { data, info } = await original.clone().autoOrient().resize({ width, withoutEnlargement: true })
        .webp({ quality: 82 }).toBuffer({ resolveWithObject: true });
      if (data.length > 2_500_000) {
        ({ data, info } = await original.clone().autoOrient().resize({ width, height: width, fit: "inside", withoutEnlargement: true })
          .webp({ quality: 70 }).toBuffer({ resolveWithObject: true }));
      }
      if (data.length > 2_500_000) throw new InvalidImage();
      output.push({ width, data, info });
    }
    return output;
  } catch {
    throw new InvalidImage("Upload a valid, still JPEG, PNG, WebP, or AVIF image. Convert HEIC files to JPEG before uploading.");
  }
}

export async function uploadOwner() {
  const db = await sessionDb();
  const { data } = await db.auth.getClaims();
  if (!data?.claims.sub) return null;
  const result = await db.from("profiles").select("id").eq("owner_id", data.claims.sub).maybeSingle();
  if (result.error) throw new Error("Couldn’t verify upload owner");
  return result.data && { id: result.data.id, userId: data.claims.sub };
}

export const stagingPath = (path: string) => path + "/original";
export const derivativePath = (path: string, width: number) => path + "/" + width + ".webp";

export async function removeMedia(path: string, stagingOnly = false) {
  const admin = privilegedDb();
  const stage = await admin.storage.from(stagingBucket).remove([stagingPath(path)]);
  if (stage.error) throw new Error("Staging delete failed");
  if (stagingOnly) return;
  const asset = await admin.storage.from(imageBucket).remove(imageWidths.map((width) => derivativePath(path, width)));
  if (asset.error) throw new Error("Asset delete failed");
}
