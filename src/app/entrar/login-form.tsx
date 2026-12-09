"use client";

import { useActionState } from "react";
import { requestLoginLink } from "@/app/actions/auth";
import { Field } from "@/components/field";

export function LoginForm({ next }: { next: string }) {
  const [state, action, pending] = useActionState(requestLoginLink, undefined);

  if (state?.sent) {
    return (
      <div role="status">
        <p className="text-lg font-bold">Confira seu e-mail</p>
        <p className="mt-1 text-muted">
          Mandamos um link de entrada para <strong className="text-forest">{state.email}</strong>. Ele vale por 20 minutos.
        </p>
        {state.devLink && (
          <a href={state.devLink} className="btn btn-outline mt-4 w-full text-sm">
            Abrir link (só em desenvolvimento)
          </a>
        )}
      </div>
    );
  }

  return (
    <form action={action} className="space-y-4" noValidate>
      <input type="hidden" name="next" value={next} />
      <Field label="Seu e-mail" name="email" type="email" autoComplete="email" inputMode="email" errors={state?.error ? [state.error] : undefined} required />
      <button type="submit" disabled={pending} className="btn btn-wine w-full">
        {pending ? "Enviando…" : "Receber link de entrada"}
      </button>
    </form>
  );
}
