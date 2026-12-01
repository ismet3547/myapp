import "server-only";

export function appOrigin() {
  return new URL(process.env.APP_URL || "http://127.0.0.1:3000").origin;
}

export function supportEmail() {
  return process.env.SUPPORT_EMAIL || "hello@example.test";
}

export function configuredSupabase() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  return url && key ? { url, key } : null;
}

export function supabaseConfig() {
  const config = configuredSupabase();
  if (!config) throw new Error("Supabase is not configured. Set its URL and publishable key.");
  return config;
}

export function authSetupMessage() {
  if (configuredSupabase()) return null;
  if (process.env.NODE_ENV !== "development") return "Account access is temporarily unavailable. Try again later.";
  const npm = process.platform === "win32" ? "npm.cmd" : "npm";
  return `Account access needs a local Supabase connection. From the project folder, run ${npm} run dev:local.`;
}

export function secureEnv(name: "SUPABASE_SECRET_KEY" | "APP_SECRET" | "CRON_SECRET") {
  const value = process.env[name];
  if (!value || (name !== "SUPABASE_SECRET_KEY" && value.length < 32)) throw new Error("Missing or invalid " + name);
  return value;
}

export function googleEnabled() { return process.env.GOOGLE_AUTH_ENABLED === "true"; }
