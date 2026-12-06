"use client";
import { useI18n } from "@/i18n/client";
import type { ReactNode } from "react";
import { Icon } from "./Icon";

export function Field({ id, label, required, hint, error, children, className }: {
  id: string; label: ReactNode; required?: boolean; hint?: ReactNode; error?: string; children: ReactNode; className?: string;
}) {
  return (
    <div className={`field ${className ?? ""}`}>
      <label htmlFor={id}>{label}{required && <span className="req" aria-hidden="true">*</span>}</label>
      {children}
      {error ? <span className="error" id={`${id}-err`} role="alert"><Icon name="alert" width={14} height={14} />{error}</span> : hint ? <span className="hint" id={`${id}-hint`}>{hint}</span> : null}
    </div>
  );
}

export const describedBy = (id: string, error?: string, hint?: boolean) => (error ? `${id}-err` : hint ? `${id}-hint` : undefined);

/** Botlar için gizli alan */
export function Honeypot({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  const { m } = useI18n();
  return (
    <div aria-hidden="true" style={{ position: "absolute", left: "-9999px", width: 1, height: 1, overflow: "hidden" }}>
      <label htmlFor="website">{m.contact.honeypot}</label>
      <input id="website" name="website" tabIndex={-1} autoComplete="off" value={value} onChange={(e) => onChange(e.target.value)} />
    </div>
  );
}
