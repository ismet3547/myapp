"use server";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { administrator, mutationError, type ActionResult } from "./data";
import { slugBase, uuid } from "./domain";
import { checked, getText, message } from "./form-utils";

export async function moderate(_:ActionResult,form:FormData):Promise<ActionResult> {
  const command=z.object({
    type:z.enum(["profile","post","service","product","report"]),id:uuid,
    intent:z.enum(["suspend","restore","remove","resolve","dismiss"]),reason:z.string().min(1,"Enter a moderation reason.").max(800),
  }).safeParse({type:form.get("type"),id:form.get("id"),intent:form.get("intent"),reason:getText(form,"reason")});
  if (!command.success) return {error:message(command.error.issues)};
  const {admin,userId}=await administrator();
  const {type,id,intent,reason}=command.data;
  const result=await admin.rpc("moderate",{p_actor:userId,p_type:type,p_id:id,p_action:intent,p_reason:reason});
  if (result.error) return mutationError(result.error);
  revalidatePath("/admin","layout");
  return {message:"Moderation action saved."};
}

export async function saveCategory(_:ActionResult,form:FormData):Promise<ActionResult> {
  const fields=z.object({
    id:z.union([z.literal(""),uuid]),name:z.string().min(1,"Enter a category name.").max(80),
    work_label:z.string().min(1).max(24),cta_label:z.string().min(1).max(50),default_action:z.enum(["booking","quote","products","contact"]),is_active:z.boolean(),
  }).safeParse({id:getText(form,"id"),name:getText(form,"name"),work_label:getText(form,"work_label"),cta_label:getText(form,"cta_label"),
    default_action:getText(form,"default_action"),is_active:checked(form,"is_active")});
  if (!fields.success) return {error:message(fields.error.issues)};
  const {admin,userId}=await administrator();
  const {id,...categories}=fields.data;
  const result=await admin.rpc("save_category",{p_actor:userId,p_id:id||(null as unknown as string),p_data:{...categories,slug:slugBase(categories.name)}});
  if (result.error) return mutationError(result.error);
  revalidatePath("/admin/categories");
  return {message:"Category saved."};
}
