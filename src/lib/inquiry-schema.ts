import { z } from "zod";
import { phoneSchema, uuid } from "./domain";
export const kinds = ["contact", "quote", "booking", "product"] as const;
export type InquiryKind = typeof kinds[number];

export const inquirySchema = z.object({
  profile_id: uuid,
  kind: z.enum(kinds),
  name: z.string().trim().min(1, "Enter your name.").max(100),
  email: z.email({ error: "Enter a valid email address." }).trim().toLowerCase().max(254),
  phone: z.union([z.literal(""), phoneSchema]).optional(),
  message: z.string().trim().max(2000),
  post_id: uuid.optional(),
  service_id: z.union([z.literal(""), uuid]).optional(),
  product_id: z.union([z.literal(""), uuid]).optional(),
  preferred_date: z.union([z.literal(""), z.iso.date()]).optional(),
  preferred_time: z.union([z.literal(""), z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/)]).optional(),
  consent: z.boolean().refine(Boolean, "Acknowledge the privacy policy before submitting."),
  company_url: z.string().max(0, "This form could not be submitted.").optional(),
}).superRefine((data, ctx) => {
  if (data.kind === "booking") {
    if (!data.service_id) ctx.addIssue({ code: "custom", message: "Choose a service.", path: ["service_id"] });
    if (!data.preferred_date) ctx.addIssue({ code: "custom", message: "Choose a preferred date.", path: ["preferred_date"] });
  }
  if (data.kind === "product" && !data.product_id) ctx.addIssue({ code: "custom", message: "Choose a product.", path: ["product_id"] });
  if (data.kind !== "booking" && !data.message) ctx.addIssue({ code: "custom", message: "Write a short message.", path: ["message"] });
});

export type InquiryInput = z.infer<typeof inquirySchema>;
