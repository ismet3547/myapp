import "server-only";
import { createClient } from "@supabase/supabase-js";
import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { secureEnv, supabaseConfig } from "@/lib/server-config";
import type { Database } from "@/lib/database.types";

const publicAuth = { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false };
const freshFetch: typeof fetch = (input, init) => fetch(input, { ...init, cache: "no-store" });

export function anonymousDb() {
  const { url, key } = supabaseConfig();
  return createClient<Database>(url, key, { auth: publicAuth, global: { fetch: freshFetch } });
}

export function privilegedDb() {
  const { url } = supabaseConfig();
  return createClient<Database>(url, secureEnv("SUPABASE_SECRET_KEY"), { auth: publicAuth, global: { fetch: freshFetch } });
}

export async function sessionDb() {
  const { url, key } = supabaseConfig();
  const jar = await cookies();
  return createServerClient<Database>(url, key, {
    global: { fetch: freshFetch },
    cookies: {
      getAll: () => jar.getAll(),
      setAll(entries) {
        try { entries.forEach(({ name, value, options }) => jar.set(name, value, options)); }
        catch { /* Server Components read cookies. The Proxy persists refreshed cookies. */ }
      },
    },
  });
}
