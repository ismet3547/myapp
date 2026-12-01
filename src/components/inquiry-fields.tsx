"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Check, Send } from "lucide-react";
import { inquirySchema, type InquiryInput, type InquiryKind } from "@/lib/inquiry-schema";
import { inquiryNames } from "@/lib/brand";
import { Field } from "./ui";

type Option = { id: string; name: string };
export type InquiryFormProps = {
  profileId: string; displayName: string; timezone: string; options: InquiryKind[]; services?: Option[]; products?: Option[];
  serviceId?: string; productId?: string; postId?: string; initialKind?: InquiryKind;
};

export function InquiryFields({ profileId, displayName, timezone, options, services = [], products = [], serviceId, productId, postId, initialKind }: InquiryFormProps) {
  const { register, handleSubmit, control, setValue, formState: { errors, isSubmitting } } = useForm<InquiryInput>({
    resolver: zodResolver(inquirySchema),
    defaultValues: { profile_id: profileId, kind: initialKind ?? options[0], service_id: serviceId || "", product_id: productId || "", post_id: postId, message: "", consent: false },
  });
  const kind = useWatch({ control, name: "kind" });
  const key = useRef<string>(null);
  const [error, setError] = useState("");
  const [receipt, setReceipt] = useState("");
  useEffect(() => {
    const choice = new URLSearchParams(window.location.search).get("inquiry");
    if (options.includes(choice as InquiryKind)) setValue("kind", choice as InquiryKind);
    const selectKind = (event: Event) => {
      if (!(event instanceof CustomEvent)) return;
      if (options.includes(event.detail)) setValue("kind", event.detail);
    };
    window.addEventListener("myapp-inquiry", selectKind);
    return () => window.removeEventListener("myapp-inquiry", selectKind);
  }, [options, setValue]);

  async function submit(data: InquiryInput) {
    setError("");
    key.current ??= crypto.randomUUID();
    try {
      const response = await fetch("/api/inquiries", { method: "POST", headers: {
        "Content-Type": "application/json", "Idempotency-Key": key.current,
      }, body: JSON.stringify(data) });
      const result = await response.json();
      if (!response.ok) {
        if (response.status === 409) key.current = null;
        setError(result.error ?? "Couldn’t save your request. Try again.");
        return;
      }
      setReceipt(result.receipt);
    } catch { setError("The request couldn’t be confirmed. Retry to check whether it was received."); }
  }

  if (receipt) return <section className="inquiry-card inquiry-success" role="status">
    <span className="success-icon"><Check size={25} /></span><h2>Request received</h2>
    <p>{displayName} has your request in their inbox. {kind === "booking" ? "Your appointment is pending until the professional confirms a time." : "They can respond using the contact details you shared."}</p>
    <small>Reference {receipt.slice(0,8).toUpperCase()}</small>
  </section>;
  const shop = kind === "product", booking = kind === "booking";
  return <section className="inquiry-card">
    <div><p className="eyebrow">Start a conversation</p><h2>Get in touch</h2><p>Send a request to {displayName}.</p></div>
    <form className="form-stack" onSubmit={(event) => void handleSubmit(submit)(event)}>
      {options.length > 1 ? <Field label="What can we help with?"><select {...register("kind")}>{options.map((item) => <option key={item} value={item}>{inquiryNames[item]} request</option>)}</select></Field> : <input type="hidden" {...register("kind")} />}
      {booking && <><Field label="Service"><select {...register("service_id")} required><option value="">Choose a service</option>{services.map((service) => <option key={service.id} value={service.id}>{service.name}</option>)}</select></Field>
        <div className="form-grid"><Field label="Preferred date"><input type="date" {...register("preferred_date")} required /></Field><Field label="Preferred time" hint="Leave blank if you’re flexible."><input type="time" {...register("preferred_time")} /></Field></div>
        <p className="small-muted">Times are in {timezone}. This is a request. Your appointment is confirmed after acceptance.</p>
      </>}
      {shop && <Field label="Product"><select {...register("product_id")} required><option value="">Choose a product</option>{products.map((product) => <option key={product.id} value={product.id}>{product.name}</option>)}</select></Field>}
      <div className="form-grid"><Field label="Your name"><input autoComplete="name" {...register("name")} required maxLength={100} /></Field><Field label="Email"><input type="email" autoComplete="email" {...register("email")} required maxLength={254} /></Field></div>
      <Field label="Phone (optional)"><input type="tel" autoComplete="tel" {...register("phone")} placeholder="+1 415 555 2671" maxLength={25} /></Field>
      <Field label={booking ? "Message (optional)" : "Message"}><textarea {...register("message")} placeholder="Tell us a little about your request." maxLength={2000} required={!booking} /></Field>
      <div className="honeypot" aria-hidden="true"><label>Leave this empty<input {...register("company_url")} tabIndex={-1} autoComplete="off" /></label></div>
      <label className="check-field"><input type="checkbox" {...register("consent")} required /><span>I’ve read the <Link href="/privacy" target="_blank">privacy policy</Link> and agree to share these details with the professional.</span></label>
      {Object.values(errors).some((item) => item?.message) && <p className="form-error" role="alert">{String(Object.values(errors).find((item) => item?.message)?.message)}</p>}
      {error && <p className="form-error" role="alert">{error}</p>}
      <button className="button primary" disabled={isSubmitting} type="submit">{isSubmitting ? "Sending…" : booking ? "Send booking request" : "Send request"} <Send size={16} /></button>
    </form>
  </section>;
}
