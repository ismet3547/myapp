import { existsSync } from "node:fs";
import { loadEnvFile } from "node:process";
import { createClient } from "@supabase/supabase-js";
import type { Database } from "../src/lib/database.types";

export function localConfig() {
  if (existsSync(".env.local")) loadEnvFile(".env.local");
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const secret = process.env.SUPABASE_SECRET_KEY, key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if (!url || !secret || !key || !["localhost","127.0.0.1"].includes(new URL(url).hostname)) throw new Error("Tests require a running local Supabase stack and .env.local.");
  return { url,secret,key,app:process.env.APP_URL || "http://127.0.0.1:3000",mail:process.env.MAILPIT_URL || "http://127.0.0.1:54324" };
}
export function testClients() {
  const {url,secret,key}=localConfig();
  const auth={persistSession:false,autoRefreshToken:false,detectSessionInUrl:false};
  return {admin:createClient<Database>(url,secret,{auth}), anonymous:()=>createClient<Database>(url,key,{auth})};
}
export async function mailbox(email:string,subject:string) {
  const {mail}=localConfig();
  const response=await fetch(new URL("/api/v1/messages?limit=100",mail));
  if (!response.ok) return null;
  const {messages}=await response.json() as {messages?: {ID:string;Subject:string;To:{Address?:string;Email?:string}[]}[]};
  const message=messages?.find((entry)=>entry.Subject.includes(subject)&&entry.To.some((to)=>(to.Address??to.Email)===email));
  if (!message) return null;
  const detail=await fetch(new URL("/api/v1/message/"+message.ID,mail));
  if (!detail.ok) return null;
  return await detail.json() as {HTML:string;Text:string;Subject:string};
}
