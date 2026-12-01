import QRCode from "qrcode";
import { publicProfile } from "@/lib/public-data";
import { appOrigin } from "@/lib/server-config";
import { apiError } from "@/lib/request-security";
export async function GET(_request: Request, { params }: { params: Promise<{ username: string }> }) {
  const profile = await publicProfile((await params).username);
  if (!profile) return apiError("Page unavailable.", 404);
  const png = await QRCode.toBuffer(appOrigin() + "/" + profile.username, { type: "png", width: 480, margin: 3 });
  return new Response(new Uint8Array(png), { headers: { "Content-Type": "image/png", "Content-Disposition": "attachment; filename=" + profile.username + "-qr.png", "Cache-Control": "no-store" } });
}
