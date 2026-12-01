"use server";
import { after } from "next/server";
import { revalidatePath } from "next/cache";
import { Temporal } from "@js-temporal/polyfill";
import { z } from "zod";
import { dashboardContext, mutationError, type ActionResult } from "./data";
import { privilegedDb } from "./supabase/clients";
import { uuid } from "./domain";
import { getText } from "./form-utils";
import { runJobs } from "./jobs";

export async function inboxAction(_: ActionResult, form: FormData): Promise<ActionResult> {
  const id = uuid.safeParse(form.get("id"));
  const action = z.enum(["read","unread","note","contacted","accept","decline","cancel","complete","archive","restore"]).safeParse(form.get("intent"));
  if (!id.success || !action.success) return { error:"This action is unavailable." };
  const { profile, userId, db } = await dashboardContext();
  let value: string | undefined;
  if (action.data === "note") {
    const note = z.string().min(1,"Write a note first.").max(2000).safeParse(getText(form,"note"));
    if (!note.success) return { error:note.error.issues[0].message };
    value = note.data;
  }
  if (action.data === "accept") {
    const booking = await db.from("bookings").select("timezone").eq("inquiry_id",id.data).eq("profile_id",profile.id).maybeSingle();
    if (booking.error) return {error:"Couldn’t verify the appointment."};
    if (booking.data) {
      try {
        const wallTime = Temporal.PlainDateTime.from(getText(form,"date")+"T"+getText(form,"time"));
        value = wallTime.toZonedDateTime(booking.data.timezone,{disambiguation:"reject"}).toInstant().toString();
      } catch { return { error:"Choose an unambiguous appointment date and time in "+booking.data.timezone+"." }; }
    }
  }
  const { error } = await privilegedDb().rpc("inbox_action",{p_owner:userId,p_profile:profile.id,p_id:id.data,p_action:action.data,...(value ? {p_value:value} : {})});
  if (error) return mutationError(error);
  if (["accept","decline","cancel"].includes(action.data)) after(async()=>{ try { await runJobs(5); } catch { console.error("Booking notification processing failed"); } });
  revalidatePath("/dashboard/inbox");
  revalidatePath("/dashboard/inbox/"+id.data);
  revalidatePath("/dashboard");
  return {message:action.data==="note"?"Note saved.":"Inquiry updated."};
}
