import { NextResponse } from "next/server";
import { apiError, safeEqual } from "@/lib/request-security";
import { secureEnv } from "@/lib/server-config";
import { maintain, runJobs } from "@/lib/jobs";

export async function POST(request: Request) {
  if (!safeEqual(request.headers.get("authorization") ?? "", "Bearer " + secureEnv("CRON_SECRET"))) return apiError("Unauthorized.",401);
  try {
    const jobs = await runJobs();
    const media = await maintain();
    return NextResponse.json({ jobs, media },{headers:{"Cache-Control":"no-store"}});
  } catch { return apiError("Maintenance could not finish.",503); }
}
