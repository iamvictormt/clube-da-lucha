"use client";

import { useActionState, useState } from "react";
import { requestLoginLink } from "@/app/actions/auth";
import { Field } from "@/components/field";

export function LoginForm({ next }: { next: string }) {
  const [state, action, pending] = useActionState(requestLoginLink, undefined);
  const [changingEmail, setChangingEmail] = useState(false);

  if (state?.sent && !changingEmail) {
    return (
      <div role="status" className="text-center">
        <div className="mx-auto grid size-16 place-items-center rounded-full bg-mustard/25 text-wine">
          <MailIcon />
        </div>
        <p className="mt-4 text-xl font-bold">Link enviado!</p>
        <p className="mt-1 text-muted">Mandamos seu acesso para</p>
        <p className="mx-auto mt-2 w-fit max-w-full truncate rounded-full bg-cream px-4 py-1.5 font-bold text-forest">
          {state.email}
        </p>

        <ol className="mt-6 space-y-3 text-left text-sm">
          <Step n={1}>Abra o e-mail do Clube da Lucha</Step>
          <Step n={2}>
            Toque em <strong>Entrar no clube</strong>
          </Step>
          <Step n={3}>Pronto, você já cai lá dentro</Step>
        </ol>

        <p className="mt-5 rounded-xl bg-cream/60 px-3 py-2 text-xs text-muted">
          O link vale por 20 minutos e funciona uma vez só. Não chegou? Dá uma olhada no spam.
        </p>

        {state.devLink && (
          <a href={state.devLink} className="btn btn-outline mt-4 w-full text-sm">
            Abrir link (só em desenvolvimento)
          </a>
        )}

        <div className="mt-5 flex items-center justify-center gap-4 text-sm">
          <form action={action}>
            <input type="hidden" name="email" value={state.email} />
            <input type="hidden" name="next" value={next} />
            <button type="submit" disabled={pending} className="font-bold text-wine underline-offset-2 hover:underline disabled:opacity-60">
              {pending ? "Reenviando…" : "Reenviar link"}
            </button>
          </form>
          <span className="h-4 w-px bg-line" aria-hidden="true" />
          <button type="button" onClick={() => setChangingEmail(true)} className="font-bold text-muted underline-offset-2 hover:underline">
            Usar outro e-mail
          </button>
        </div>
      </div>
    );
  }

  return (
    <form action={action} onSubmit={() => setChangingEmail(false)} className="space-y-4" noValidate>
      <input type="hidden" name="next" value={next} />
      <Field label="Seu e-mail" name="email" type="email" autoComplete="email" inputMode="email" errors={state?.error ? [state.error] : undefined} required />
      <button type="submit" disabled={pending} className="btn btn-wine w-full">
        {pending ? "Enviando…" : "Receber link de entrada"}
      </button>
    </form>
  );
}

function Step({ n, children }: { n: number; children: React.ReactNode }) {
  return (
    <li className="flex items-center gap-3">
      <span className="grid size-7 shrink-0 place-items-center rounded-full bg-forest text-xs font-bold text-cream">{n}</span>
      <span>{children}</span>
    </li>
  );
}

function MailIcon() {
  return (
    <svg viewBox="0 0 24 24" className="size-8" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <rect x="3" y="5" width="18" height="14" rx="2.5" />
      <path d="m3.5 7 8.5 6 8.5-6" />
    </svg>
  );
}
