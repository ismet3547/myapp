"use client";

import { createContext, startTransition, useActionState, useContext, type ReactNode } from "react";
import type { Action } from "@/lib/data";

const Pending = createContext(false);
export function ActionForm({ action, children, className = "form-stack" }: { action: Action; children: ReactNode; className?: string }) {
  const [state, submit, pending] = useActionState(action, {});
  return <form action={submit} className={className} onSubmit={(event) => {
    event.preventDefault();
    if (pending) return;
    const data = new FormData(event.currentTarget, (event.nativeEvent as SubmitEvent).submitter);
    startTransition(() => submit(data));
  }}>
    <Pending.Provider value={pending}>{children}</Pending.Provider>
    {state.error && <p className="form-error" role="alert">{state.error}</p>}
    {state.message && <p className="form-success" role="status">{state.message}</p>}
  </form>;
}

export function Submit({ children, variant = "primary", name, value, confirm }: {
  children: ReactNode; variant?: "primary" | "secondary" | "danger" | "small"; name?: string; value?: string; confirm?: string;
}) {
  const pending = useContext(Pending);
  return <button className={"button " + variant} type="submit" disabled={pending} name={name} value={value}
    onClick={confirm ? (event) => { if (!window.confirm(confirm)) event.preventDefault(); } : undefined}>{pending ? "Saving…" : children}</button>;
}
