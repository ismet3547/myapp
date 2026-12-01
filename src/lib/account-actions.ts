"use server";
import { after } from "next/server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { dashboardContext, mutationError, type ActionResult } from "./data";
import { privilegedDb } from "./supabase/clients";
import { runJobs } from "./jobs";

export async function changePassword(_:ActionResult,form:FormData):Promise<ActionResult> {
  const {db}=await dashboardContext();
  const input=z.object({current:z.string().min(8).max(128),next:z.string().min(8).max(128)}).safeParse({current:form.get("current"),next:form.get("next")});
  if (!input.success) return {error:"Enter your current password and a new password with at least eight characters."};
  const {data,error:identityError}=await db.auth.getUser();
  if (identityError||!data.user?.email) return {error:"Sign in again before changing your password."};
  const proof=await db.auth.signInWithPassword({email:data.user.email,password:input.data.current});
  if (proof.error) return {error:"The current password is incorrect."};
  const result=await db.auth.updateUser({password:input.data.next});
  if (result.error) return {error:"Couldn’t update your password. Choose another password and try again."};
  return {message:"Password updated."};
}

export async function deleteAccount(_:ActionResult,form:FormData):Promise<ActionResult> {
  const {db,profile,userId}=await dashboardContext();
  if (String(form.get("confirmation")??"").trim()!==profile.username) return {error:"Type your username to confirm permanent deletion."};
  const verified=await db.auth.getUser();
  if (verified.error||verified.data.user?.id!==userId) return {error:"Sign in again to request account deletion."};
  const result=await privilegedDb().rpc("begin_deletion",{p_owner:userId,p_profile:profile.id});
  if (result.error) return mutationError(result.error);
  revalidatePath("/"+profile.username);
  const signedOut=await db.auth.signOut();
  if (signedOut.error) console.error("Could not revoke account session",signedOut.error.code);
  after(async()=>{try {await runJobs(5);} catch {console.error("Account deletion processing failed");}});
  redirect("/login?deleted=1");
}
