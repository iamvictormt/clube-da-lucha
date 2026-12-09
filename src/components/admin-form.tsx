"use client";

import { useActionState } from "react";
import type { AdminState } from "@/app/actions/admin";

export { Check } from "./controls";

/** Formulário do admin com mensagem de sucesso/erro. */
export function AdminForm({
  action,
  submit,
  children,
  className = "space-y-3",
  danger = false,
  submitClassName = "",
}: {
  action: (s: AdminState, f: FormData) => Promise<AdminState>;
  submit: string;
  children: React.ReactNode;
  className?: string;
  danger?: boolean;
  submitClassName?: string;
}) {
  const [state, formAction, pending] = useActionState(action, undefined);
  return (
    <form action={formAction} className={className}>
      {children}
      {state?.error && (
        <p role="alert" className="rounded-xl bg-wine/10 px-3 py-2 text-sm font-bold text-wine sm:col-span-full">
          {state.error}
        </p>
      )}
      {state?.ok && (
        <p role="status" className="rounded-xl bg-leaf/12 px-3 py-2 text-sm font-bold text-leaf sm:col-span-full">
          {state.ok}
        </p>
      )}
      <button type="submit" disabled={pending} className={`btn ${danger ? "btn-outline" : "btn-wine"} w-full sm:w-auto ${submitClassName}`}>
        {pending ? "Salvando…" : submit}
      </button>
    </form>
  );
}

export function L({ label, hint, children, className = "" }: { label: string; hint?: string; children: React.ReactNode; className?: string }) {
  return (
    <label className={`block min-w-0 text-sm ${className}`}>
      <span className="mb-1.5 block font-bold">{label}</span>
      {children}
      {hint && <span className="mt-1 block text-xs text-muted">{hint}</span>}
    </label>
  );
}

