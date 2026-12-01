"use client";
import { useEffect, useRef } from "react";
export function DetectedZone() {
  const field = useRef<HTMLInputElement>(null);
  useEffect(() => {
    if (field.current) field.current.value = Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC";
  }, []);
  return <input ref={field} type="hidden" name="timezone" defaultValue="UTC" />;
}
