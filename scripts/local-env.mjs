import { execFileSync } from "node:child_process";
import { randomBytes } from "node:crypto";
import { existsSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

const cli = fileURLToPath(new URL("../node_modules/supabase/dist/supabase.js", import.meta.url));
const native = process.env.SUPABASE_EXPERIMENTAL_STACK === "1";
const args = native ? ["stack","status","--env","--output-format","text"] : ["status","-o","env"];
const output = execFileSync(process.execPath,[cli,...args],{encoding:"utf8",stdio:["ignore","pipe","ignore"]});
const local = Object.fromEntries(output.split(/\r?\n/).map((line)=>/^([A-Z_]+)=(.*)$/.exec(line)).filter(Boolean).map(([,key,raw])=>[key,raw.trim().replace(/^["']|["']$/g,"")]));
const hostname = local.API_URL ? new URL(local.API_URL).hostname : "";
if (!["127.0.0.1","localhost"].includes(hostname)) throw new Error("Start local Supabase before generating development configuration.");
const target = ".env.local";
if (existsSync(target)) throw new Error(".env.local already exists. Preserve it or move it aside before regenerating.");
const config = {
  APP_URL: "http://127.0.0.1:3000",
  NEXT_PUBLIC_SUPABASE_URL: local.API_URL,
  NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: local.PUBLISHABLE_KEY || local.ANON_KEY,
  SUPABASE_SECRET_KEY: local.SECRET_KEY || local.SERVICE_ROLE_KEY,
  APP_SECRET: randomBytes(32).toString("hex"),
  CRON_SECRET: randomBytes(32).toString("hex"),
  EMAIL_TRANSPORT: "mailpit",
  MAILPIT_URL: local.MAILPIT_URL || local.INBUCKET_URL || "http://127.0.0.1:54324",
  EMAIL_FROM: "MyApp <hello@example.test>",
  SUPPORT_EMAIL: "hello@example.test",
};
if (Object.values(config).some((item)=>!item)) throw new Error("Local Supabase configuration is incomplete.");
writeFileSync(target,Object.entries(config).map(([key,value])=>key+"="+JSON.stringify(value)).join("\n")+"\n",{mode:0o600,flag:"wx"});
console.log("Created .env.local from the local Supabase stack.");
