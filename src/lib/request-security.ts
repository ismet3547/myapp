import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";
import { NextResponse } from "next/server";
import { appOrigin, secureEnv } from "./server-config";
import { privilegedDb } from "./supabase/clients";

export function digest(value: string) {
  return createHmac("sha256", secureEnv("APP_SECRET")).update(value).digest("hex");
}

export function safeEqual(left: string, right: string) {
  const a = Buffer.from(left), b = Buffer.from(right);
  return a.length === b.length && timingSafeEqual(a, b);
}

export function sameOrigin(request: Request) {
  return request.headers.get("origin") === appOrigin() && request.headers.get("sec-fetch-site") !== "cross-site";
}

export function apiError(error: string, status: number, headers?: HeadersInit) {
  return NextResponse.json({ error }, { status, headers: { "Cache-Control": "no-store", ...headers } });
}

export async function readJson(request: Request, maxLength = 12_000): Promise<unknown> {
  if (!request.headers.get("content-type")?.toLowerCase().startsWith("application/json")) throw new Error("Expected JSON");
  if (!request.body || Number(request.headers.get("content-length")) > maxLength) throw new Error("Invalid request size");
  const reader = request.body.getReader(), decoder = new TextDecoder();
  let size = 0, body = "";
  try {
    for (;;) {
      const { value, done } = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > maxLength) { await reader.cancel(); throw new Error("Request too large"); }
      body += decoder.decode(value, { stream: true });
    }
  } finally { reader.releaseLock(); }
  return JSON.parse(body + decoder.decode());
}

export async function rateAllowed(request: Request, scope: string, limit: number, seconds: number) {
  const address = process.env.VERCEL === "1"
    ? request.headers.get("x-vercel-forwarded-for")?.split(",")[0]?.trim()
    : "local";
  const window = Math.floor(Date.now() / (seconds * 1000));
  const { data, error } = await privilegedDb().rpc("take_rate", {
    p_window: digest([scope, address || "unknown", window].join("/")), p_limit: limit, p_seconds: seconds * 2,
  });
  if (error) { console.error("Rate limit unavailable", error.code); throw new Error("Rate limit unavailable"); }
  return data === true;
}
