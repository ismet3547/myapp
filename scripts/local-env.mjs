import { execFileSync } from "node:child_process";
import { randomBytes } from "node:crypto";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { parseEnv } from "node:util";

function fail(message) {
  console.error(message);
  process.exit(1);
}

const target = ".env.local";
const reuse = process.argv.includes("--reuse");
if (existsSync(target) && !reuse) fail(".env.local already exists. Keep it unless you need to regenerate your local configuration.");

const cli = fileURLToPath(new URL("../node_modules/supabase/dist/supabase.js", import.meta.url));
const windows = process.platform === "win32";
const npm = windows ? "npm.cmd" : "npm";
const npx = windows ? "npx.cmd" : "npx";
const native = process.env.SUPABASE_EXPERIMENTAL_STACK === "1";
const start = `${npx} supabase ${native ? "stack start" : "start"}`;
const args = native ? ["stack", "status", "--env", "--output-format", "text"] : ["status", "-o", "env"];
if (!existsSync(cli)) fail(`The local Supabase CLI is missing. Run ${npm} ci first.`);

let output;
try {
  output = execFileSync(process.execPath, [cli, ...args], { encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] });
} catch (error) {
  const diagnostic = `${error.stderr ?? ""}\n${error.stdout ?? ""}`;
  if (!native && /dockerDesktopLinuxEngine|docker\.sock|failed to connect to (the )?docker|docker daemon is not running|is the docker daemon running/i.test(diagnostic)) {
    const docker = windows ? "Open Docker Desktop in Linux containers mode" : "Start your local Docker engine";
    fail(`The Docker engine is unreachable. ${docker}, check that docker info succeeds, then run ${start}.`);
  }
  fail(`Could not read the local Supabase stack. Run ${start} and wait for it to finish before generating .env.local.`);
}

const local = Object.fromEntries(output.split(/\r?\n/).map((line)=>/^([A-Z_]+)=(.*)$/.exec(line)).filter(Boolean).map(([,key,raw])=>[key,raw.trim().replace(/^["']|["']$/g,"")]));
const hostname = URL.canParse(local.API_URL) ? new URL(local.API_URL).hostname : "";
if (!["127.0.0.1", "localhost"].includes(hostname)) fail(`A local Supabase API URL is required. Check the output of ${start}.`);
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
if (Object.values(config).some((item)=>!item)) fail("Local Supabase configuration is incomplete. Check that the local stack is ready.");
if (existsSync(target)) {
  const existing = parseEnv(readFileSync(target, "utf8"));
  const existingUrl = existing.NEXT_PUBLIC_SUPABASE_URL;
  if (!URL.canParse(existingUrl) || new URL(existingUrl).href !== new URL(local.API_URL).href
      || ![local.PUBLISHABLE_KEY, local.ANON_KEY].filter(Boolean).includes(existing.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY)
      || ![local.SECRET_KEY, local.SERVICE_ROLE_KEY].filter(Boolean).includes(existing.SUPABASE_SECRET_KEY)) {
    fail(".env.local points to a different Supabase configuration. Move it aside before generating local settings.");
  }
  console.log("Using the existing .env.local for the local Supabase stack.");
} else {
  writeFileSync(target,Object.entries(config).map(([key,value])=>key+"="+JSON.stringify(value)).join("\n")+"\n",{mode:0o600,flag:"wx"});
  console.log("Created .env.local from the local Supabase stack.");
}
