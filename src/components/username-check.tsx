"use client";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ArrowRight, Check, AtSign } from "lucide-react";
import { usernameSchema } from "@/lib/domain";
import { useInteractive } from "./use-interactive";

type Status = { name: string; message: string; available: boolean; checking?: boolean };

export function UsernameHint({ value }: { value: string }) {
  useEffect(() => { try { sessionStorage.setItem("myapp.username", value); } catch {} }, [value]);
  return <p className="username-hint"><AtSign size={16} aria-hidden="true" /> You selected <strong>{value}</strong></p>;
}

export function UsernameCheck({ inline = false, domain, initial = "" }: { inline?: boolean; domain: string; initial?: string }) {
  const ready = useInteractive();
  const field = useRef<HTMLInputElement>(null);
  const [name, setName] = useState(initial);
  const [status, setStatus] = useState<Status>();
  useEffect(() => {
    const current = field.current?.value;
    let saved = "";
    try { if (inline && !initial) saved = sessionStorage.getItem("myapp.username") || ""; } catch {}
    if (current || saved) {
      const timer = setTimeout(() => setName(current || saved), 0);
      return () => clearTimeout(timer);
    }
  }, [inline, initial]);
  const input = usernameSchema.safeParse(name);
  const normalized = input.success ? input.data : null;
  useEffect(() => {
    if (!normalized) return;
    const controller = new AbortController();
    const timer = setTimeout(async () => {
      setStatus({ name: normalized, message: "Checking…", available: false, checking: true });
      try {
        const res = await fetch("/api/usernames/" + encodeURIComponent(normalized), { signal: controller.signal });
        const result = await res.json();
        if (!controller.signal.aborted) setStatus({ name: normalized, available: result.available === true, message: result.error ?? (result.available ? "Available" : "Already claimed") });
      } catch {
        if (!controller.signal.aborted) setStatus({ name: normalized, available: false, message: "Couldn’t check availability. Try again." });
      }
    }, 350);
    return () => { clearTimeout(timer); controller.abort(); };
  }, [normalized]);
  const current = status?.name === normalized ? status : undefined;
  const helper = name && !input.success ? input.error.issues[0].message : current?.message;
  return <div className={inline ? "username-control" : "username-control home-check"}>
    <label className="sr-only" htmlFor="username-field">Username</label>
    <div className="username-input"><span>{domain}/</span><input ref={field} id="username-field" name="username" autoComplete="off" autoCapitalize="none" spellCheck={false} required={inline} readOnly={!ready} value={name} placeholder="yourname" maxLength={30} onChange={(e) => setName(e.target.value)} aria-describedby="username-status" />
      {!inline && <Link className="username-arrow" href={normalized ? "/register?username=" + encodeURIComponent(normalized) : "/register"} aria-label="Claim this username"><ArrowRight size={19} /></Link>}
    </div>
    <p id="username-status" aria-live="polite" className={current?.available ? "status-ok" : "status-muted"}>{current?.available && <Check size={14} aria-hidden="true" />}{helper || (inline ? "Your username becomes your public page address." : "Check your username availability")}</p>
  </div>;
}
