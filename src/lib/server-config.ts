import "server-only";

export function appOrigin() {
  return new URL(process.env.APP_URL || "http://127.0.0.1:3000").origin;
}

export function supportEmail() {
  return process.env.SUPPORT_EMAIL || "hello@example.test";
}

export function supabaseConfig() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if (!url || !key) throw new Error("Supabase is not configured. Set its URL and publishable key.");
  return { url, key };
}

export function secureEnv(name: "SUPABASE_SECRET_KEY" | "APP_SECRET" | "CRON_SECRET") {
  const value = process.env[name];
  if (!value || (name !== "SUPABASE_SECRET_KEY" && value.length < 32)) throw new Error("Missing or invalid " + name);
  return value;
}

export function googleEnabled() { return process.env.GOOGLE_AUTH_ENABLED === "true"; }
