import { z } from "zod";
import { reservedUsernames } from "./brand";

export const usernameSchema = z.string().trim().toLowerCase()
  .regex(/^[a-z0-9_-]{3,30}$/, "Use 3–30 letters, numbers, hyphens, or underscores.")
  .refine((name) => !reservedUsernames.has(name), "This username is reserved.");

export const uuid = z.uuid();
export const phoneSchema = z.string().trim().regex(/^\+[1-9]\d{6,14}$/, "Use an international number, such as +14155552671.");
export const httpsUrl = z.string().trim().max(400).refine((value) => {
  try {
    const url = new URL(value);
    return url.protocol === "https:" && Boolean(url.hostname) && !url.username && !url.password;
  } catch { return false; }
}, "Enter an HTTPS URL without credentials.");
export const timeZoneSchema = z.string().min(1).max(80).refine((zone) => {
  try { new Intl.DateTimeFormat("en", { timeZone: zone }); return !zone.startsWith("+") && !zone.startsWith("-"); }
  catch { return false; }
}, "Choose a valid time zone.");

export function slugBase(value: string) {
  return value.normalize("NFKD").replace(/[\u0300-\u036f]/g, "").toLowerCase()
    .replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 64).replace(/-$/, "") || "item";
}

export const currencies = Intl.supportedValuesOf("currency");
export const currencySchema = z.string().refine((value) => currencies.includes(value), "Choose a supported currency.");
function currencyDigits(currency: string) {
  return new Intl.NumberFormat("en", { style: "currency", currency }).resolvedOptions().maximumFractionDigits ?? 2;
}

export function priceToMinor(value: string, currency: string) {
  const match = /^(\d{1,9})(?:\.(\d+))?$/.exec(value.trim());
  const digits = currencyDigits(currency);
  if (!match || (match[2]?.length ?? 0) > digits) return null;
  const amount = Number(match[1]) * 10 ** digits + Number((match[2] ?? "").padEnd(digits, "0"));
  return Number.isSafeInteger(amount) && amount <= 100_000_000 ? amount : null;
}

export function priceInput(amount: number | null, currency: string) {
  return amount === null ? "" : String(amount / 10 ** currencyDigits(currency));
}

export function priceLabel(amount: number | null, currency: string, type = "fixed") {
  if (type === "free") return "Free";
  if (amount === null || type === "quote") return "Custom quote";
  const price = new Intl.NumberFormat("en", { style: "currency", currency }).format(amount / 10 ** currencyDigits(currency));
  return type === "starting" ? "From " + price : price;
}

export function safeNext(path: string | null) {
  if (!path || !/^\/(?:dashboard(?:\/[a-z/-]*)?|onboarding)$/.test(path)) return "/dashboard";
  return path;
}

export function readableAccent(accent: string, dark: boolean) {
  const rgb = [1, 3, 5].map((index) => Number.parseInt(accent.slice(index, index + 2), 16) / 255);
  const lum = rgb.reduce((sum, channel, i) => sum + [0.2126, 0.7152, 0.0722][i] *
    (channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4), 0);
  const foreground = lum > 0.179 ? "#000000" : "#ffffff";
  const linkContrast = dark ? (lum + 0.05) / (0.012 + 0.05) : (1.0 + 0.05) / (lum + 0.05);
  return { accent, foreground, link: linkContrast >= 4.5 ? accent : dark ? "#ededed" : "#18181b" };
}

export const bookingActions: Record<string, readonly string[]> = {
  pending: ["contacted", "accept", "decline"],
  accepted: ["cancel", "complete"],
  declined: ["archive"], cancelled: ["archive"], completed: ["archive"],
};
