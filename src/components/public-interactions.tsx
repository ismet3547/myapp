"use client";

import dynamic from "next/dynamic";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { Copy, Flag, Share2 } from "lucide-react";
import type { InquiryKind } from "@/lib/inquiry-schema";
import { reportReasons } from "@/lib/brand";
import { Field } from "./ui";
import { useInteractive } from "./use-interactive";
import type { InquiryFormProps } from "./inquiry-fields";

export type Target = { profile: string; target: string; kind: "profile" | "post" | "service" | "product" };
type AnalyticsEvent = "profile_view" | "post_view" | "service_view" | "product_view" | "contact_click" | "social_click" | "external_shop_click" | "profile_shared";

function track(target: Target, name: AnalyticsEvent) {
  let source = "";
  try { if (document.referrer) source = new URL(document.referrer).hostname.toLowerCase(); } catch {}
  void fetch("/api/analytics", {
    method: "POST", headers: { "Content-Type": "application/json" }, keepalive: true,
    body: JSON.stringify({ ...target, name, nonce: crypto.randomUUID(), source }),
  }).then((response) => { if (!response.ok) console.debug("Analytics request was declined"); }).catch(() => {});
}
export function Tracker({ profile, target, kind }: Target) {
  useEffect(() => {
    const run = () => track({ profile, target, kind }, kind + "_view" as AnalyticsEvent);
    if (document.visibilityState === "visible") run();
    else document.addEventListener("visibilitychange", run, { once: true });
    return () => document.removeEventListener("visibilitychange", run);
  }, [profile, target, kind]);
  return null;
}

export function TrackingLink({ target, event, href, children, external = false, className }: {
  target: Target; event: AnalyticsEvent; href: string; children: ReactNode; external?: boolean; className?: string;
}) {
  return <a href={href} className={className} target={external ? "_blank" : undefined} rel={external ? "noopener noreferrer" : undefined} onClick={() => track(target,event)}>{children}</a>;
}

export function Share({ url, title, target, compact = false }: { url: string; title: string; target?: Target; compact?: boolean }) {
  const [result, setResult] = useState("");
  async function share() {
    try {
      if (!compact && navigator.share) await navigator.share({ title, url });
      else await navigator.clipboard.writeText(url);
      setResult(compact || !navigator.share ? "Link copied" : "Link shared");
      if (target?.kind === "profile") track(target,"profile_shared");
    } catch (error) {
      if (error instanceof Error && error.name === "AbortError") return;
      setResult("Copy this link: " + url);
    }
  }
  return <div className="share-control"><button className="button secondary" type="button" onClick={share}>
    {compact ? <Copy size={16} /> : <Share2 size={16} />}{compact ? "Copy link" : "Share"}
  </button>{result && <span className="share-result" role="status">{result}</span>}</div>;
}

const InquiryFields = dynamic(() => import("./inquiry-fields").then((module) => module.InquiryFields), {
  ssr: false,
  loading: () => <section className="inquiry-card" aria-busy="true"><h2>Get in touch</h2><p>Loading contact form…</p></section>,
});

export function InquiryForm(props: InquiryFormProps & { defer?: boolean }) {
  const anchor = useRef<HTMLDivElement>(null);
  const [opened, setOpened] = useState(false);
  const [selected, setSelected] = useState<InquiryKind>();
  const ready = useInteractive();

  useEffect(() => {
    if (!props.defer || opened || !anchor.current) return;
    if (!("IntersectionObserver" in window)) {
      const timer = setTimeout(() => setOpened(true), 0);
      return () => clearTimeout(timer);
    }
    const observer = new IntersectionObserver((entries) => {
      if (entries.some((entry) => entry.isIntersecting)) setOpened(true);
    }, { rootMargin: "120px" });
    observer.observe(anchor.current);
    return () => observer.disconnect();
  }, [props.defer, opened]);

  useEffect(() => {
    const open = (event: Event) => {
      if (!(event instanceof CustomEvent) || !props.options.includes(event.detail)) return;
      setSelected(event.detail);
      setOpened(true);
    };
    window.addEventListener("myapp-inquiry", open);
    return () => window.removeEventListener("myapp-inquiry", open);
  }, [props.options]);

  const formKey = [props.profileId, props.serviceId, props.productId, props.postId].join("/");
  return <div id="inquire" ref={anchor} className="inquiry-anchor">
    {ready && (opened || !props.defer) ? <InquiryFields key={formKey} {...props} initialKind={selected ?? props.initialKind} /> :
      <section className="inquiry-card"><h2>Get in touch</h2><p>Send a request to {props.displayName}.</p>
        <div><button type="button" className="button secondary" onClick={() => setOpened(true)} disabled={!ready}>Open inquiry form</button></div>
      </section>}
  </div>;
}

export function ContactLink({ target, kind, className, children }: { target: Target; kind: InquiryKind; className: string; children: ReactNode }) {
  return <a className={className} href="#inquire" onClick={() => {
    track(target, "contact_click");
    window.dispatchEvent(new CustomEvent("myapp-inquiry", { detail: kind }));
  }}>{children}</a>;
}

export function Report({ target }: { target: Target }) {
  const [state, setState] = useState({ pending: false, error: "", sent: false });
  return <details className="report-control"><summary><Flag size={14} /> {target.kind === "profile" ? "Report profile" : "Report content"}</summary>
    {state.sent ? <p className="form-success" role="status">Report received. Thank you.</p> : <form className="form-stack" onSubmit={async (e) => {
      e.preventDefault();
      setState({ pending: true, error: "", sent: false });
      const form = new FormData(e.currentTarget);
      try {
        const response = await fetch("/api/reports", { method: "POST", headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ profile: target.profile, target: target.target, type: target.kind, reason: form.get("reason"), detail: form.get("detail") }) });
        const data = await response.json();
        setState({ pending: false, error: response.ok ? "" : data.error, sent: response.ok });
      } catch { setState({ pending: false, error: "Couldn’t send your report.", sent: false }); }
    }}>
      <Field label="Reason"><select name="reason" required>{Object.entries(reportReasons).map(([reason,label]) => <option key={reason} value={reason}>{label}</option>)}</select></Field>
      <Field label="Details (optional)"><textarea name="detail" maxLength={800} /></Field>
      {state.error && <p className="form-error" role="alert">{state.error}</p>}
      <button type="submit" className="button secondary" disabled={state.pending}>{state.pending ? "Sending…" : "Send report"}</button>
    </form>}
  </details>;
}
