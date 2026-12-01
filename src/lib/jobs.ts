import "server-only";
import { Resend } from "resend";
import { brand } from "./brand";
import { appOrigin } from "./server-config";
import { privilegedDb } from "./supabase/clients";
import { dataOrThrow, optionalData } from "./data";
import { removeMedia } from "./media";
import type { Tables } from "./database.types";

type Job = Tables<{schema:"private"},"jobs">;

function escapeHtml(value: string) {
  return value.replace(/[&<>"']/g, (c) => ({ "&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;", "'":"&#39;" })[c]!);
}

function emailBody(title: string, text: string, action?: { url: string; label: string }) {
  return '<html><body style="background:#fafaf9;color:#18181b;padding:28px;font:16px/1.55 Arial,sans-serif">'
    + '<div style="max-width:530px;margin:auto;background:#fff;border:1px solid #e4e4e7;border-radius:12px;padding:25px">'
    + '<p style="font-weight:bold">' + brand.name + "</p><h1>" + escapeHtml(title) + "</h1><p>" + escapeHtml(text) + "</p>"
    + (action ? '<p><a style="background:#18181b;color:#fff;border-radius:6px;text-decoration:none;padding:10px 14px;display:inline-block" href="'
      + escapeHtml(action.url) + '">' + escapeHtml(action.label) + "</a></p>" : "")
    + "</div></body></html>";
}

function recipientFromConfig() {
  const sender = process.env.EMAIL_FROM;
  if (!sender) throw new Error("Sender configuration missing");
  return sender;
}

async function send(job: Job, to: string, subject: string, text: string, action?: { url: string; label: string }) {
  const html = emailBody(subject,text,action), from = recipientFromConfig();
  const plain = text + (action ? "\n\n" + action.label + " " + action.url : "");
  if (process.env.EMAIL_TRANSPORT === "resend" && process.env.RESEND_API_KEY) {
    const { error } = await new Resend(process.env.RESEND_API_KEY).emails.send({ from,to,subject,text:plain,html }, { idempotencyKey: job.key });
    if (error) throw new Error("Provider refused the message");
    return;
  }
  if (process.env.EMAIL_TRANSPORT === "mailpit" && /^(localhost|127\.0\.0\.1)$/.test(new URL(appOrigin()).hostname)) {
    const base = process.env.MAILPIT_URL ?? "http://127.0.0.1:54324";
    if (!/^(localhost|127\.0\.0\.1)$/.test(new URL(base).hostname)) throw new Error("Local email sink is misconfigured");
    const sender = /^(.*?)\s*<([^>]+)>$/.exec(from);
    const res = await fetch(new URL("/api/v1/send",base), { method:"POST", headers:{"Content-Type":"application/json"},
      body: JSON.stringify({ From: { Name: sender?.[1] || brand.name, Email: sender?.[2] || from }, To:[{ Email:to }],
        Subject: "[DEV] " + subject, HTML:html, Text:plain }), signal:AbortSignal.timeout(8000) });
    if (!res.ok) throw new Error("Local email sink refused the message");
    return;
  }
  throw new Error("Email transport is unconfigured");
}

async function run(job: Job) {
  const admin = privilegedDb();
  const ownerId = job.payload && typeof job.payload === "object" && !Array.isArray(job.payload) && typeof job.payload.owner_id === "string" ? job.payload.owner_id : null;
  if (job.kind === "delete_account") {
    if (!ownerId) throw new Error("Deletion job has no account");
    if (job.profile_id) {
      const media = dataOrThrow(await admin.from("media").select("path").eq("profile_id",job.profile_id));
      for (const item of media) await removeMedia(item.path);
    }
    const { error } = await admin.auth.admin.deleteUser(ownerId);
    if (error && error.status !== 404) throw new Error("Account removal failed");
    return;
  }
  if (job.kind === "welcome" && ownerId) {
    const { data, error } = await admin.auth.admin.getUserById(ownerId);
    if (error && error.status !== 404) throw new Error("Couldn’t retrieve account");
    if (data?.user?.email) await send(job,data.user.email,"Welcome to MyApp","Create a home for your work and start receiving real customer inquiries.", { url:appOrigin()+"/onboarding",label:"Set up your page" });
    return;
  }
  if (!job.profile_id || !job.inquiry_id) return;
  const [profileResult,inquiryResult] = await Promise.all([
    admin.from("profiles").select("display_name,owner_id,deleting_at").eq("id",job.profile_id).maybeSingle(),
    admin.from("inquiries").select("kind,customer_email").eq("id",job.inquiry_id).eq("profile_id",job.profile_id).maybeSingle(),
  ]);
  const profile = optionalData(profileResult), inquiry = optionalData(inquiryResult);
  if (!profile || profile.deleting_at || !inquiry) return;
  if (job.kind === "new_inquiry") {
    const owner = await admin.auth.admin.getUserById(profile.owner_id);
    if (owner.error || !owner.data.user.email) throw new Error("Professional email unavailable");
    await send(job,owner.data.user.email,inquiry.kind === "booking" ? "New booking request" : "New customer inquiry",
      "A visitor sent you a request. Open your private inbox to review the details.",{ url:appOrigin()+"/dashboard/inbox/"+job.inquiry_id,label:"View inquiry" });
  } else if (job.kind === "booking_received") {
    await send(job,inquiry.customer_email,"Booking request received","Your request was received by "+profile.display_name+". They’ll confirm the date and time if they can accept it.");
  } else if (job.kind === "booking_accepted") {
    const booking = dataOrThrow(await admin.from("bookings").select("confirmed_start,timezone,service_name").eq("inquiry_id",job.inquiry_id).single());
    if (!booking.confirmed_start) throw new Error("Appointment details unavailable");
    const date = new Intl.DateTimeFormat("en",{dateStyle:"full",timeStyle:"short",timeZone:booking.timezone}).format(new Date(booking.confirmed_start));
    await send(job,inquiry.customer_email,"Booking confirmed",profile.display_name+" accepted your request for "+booking.service_name+" on "+date+" ("+booking.timezone+").");
  } else {
    const cancelled = job.kind === "booking_cancelled";
    await send(job,inquiry.customer_email,cancelled ? "Booking cancelled" : "Booking request declined",
      cancelled ? profile.display_name+" cancelled your confirmed appointment." : profile.display_name+" was unable to accept your booking request.");
  }
}

export async function runJobs(count = 10) {
  const admin = privilegedDb();
  const jobs = dataOrThrow(await admin.rpc("claim_jobs",{p_count:count})) as Job[];
  for (const job of jobs) {
    let failure = "";
    try { await run(job); }
    catch (error) { failure = error instanceof Error ? error.message : "Processing failed"; }
    const result = await admin.rpc("finish_job", { p_id:job.id,p_attempt:job.attempts,p_ok:!failure,p_error:failure });
    if (result.error) console.error("Notification job could not be updated",result.error.code);
    if (failure) console.error("Background job needs attention",job.kind,job.attempts);
  }
  return jobs.length;
}

export async function sendWelcome(ownerId: string) {
  try {
    const { error } = await privilegedDb().rpc("queue_welcome", { p_owner: ownerId });
    if (error) {
      console.error("Welcome queue failed", error.code);
      return;
    }
    await runJobs(5);
  } catch {
    console.error("Welcome notification processing failed");
  }
}

export async function maintain() {
  const admin = privilegedDb();
  optionalData(await admin.rpc("retire_media",{p_count:40}));
  const tasks = dataOrThrow(await admin.rpc("maintenance_media",{p_count:40}));
  for (const task of tasks) {
    try {
      await removeMedia(task.path,!task.remove_asset);
      if (task.remove_asset) optionalData(await admin.from("media").delete().eq("id",task.id).eq("status","rejected"));
      else optionalData(await admin.from("media").update({staging_removed_at:new Date().toISOString()}).eq("id",task.id));
    } catch { console.error("Media cleanup will retry"); }
  }
  return tasks.length;
}
