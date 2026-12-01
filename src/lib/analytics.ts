import "server-only";
import { z } from "zod";
import { dataOrThrow } from "./data";
import { privilegedDb } from "./supabase/clients";

const analytics = z.object({
  profileViews: z.number(), sessions: z.number(), contactClicks: z.number(),
  inquiries: z.number(), bookings: z.number(), accepted: z.number(), products: z.number(),
  days: z.array(z.object({ date: z.string(), views: z.number() })),
  posts: z.array(z.object({ id: z.string(), title: z.string(), slug: z.string(), views: z.number() })),
  sources: z.array(z.object({ source: z.string(), views: z.number() })),
});

export async function dashboardAnalytics(profile: string, owner: string, days: number) {
  const value = dataOrThrow(await privilegedDb().rpc("analytics_summary", { p_profile: profile, p_owner: owner, p_days: days }));
  return analytics.parse(value);
}
