import type { Metadata } from "next";
import { Suspense } from "react";
import Link from "next/link";
import { AuthShell } from "@/components/auth-shell";
import { safeNext } from "@/lib/safe-next";
import { emailLoginEnabled, googleLoginEnabled } from "@/lib/login-methods";
import { LoginForm } from "./login-form";

export const metadata: Metadata = { title: "Entrar no clube" };

const ERRORS: Record<string, string> = {
  link: "Esse link não vale mais. Peça um novo abaixo.",
  expirado: "O link venceu. Peça um novo abaixo.",
  google: "Não deu para entrar com o Google. Tente de novo ou use seu e-mail.",
  sessao: "Sua sessão expirou. Entre de novo para terminar o cadastro.",
};

export default function LoginPage({ searchParams }: PageProps<"/entrar">) {
  return (
    <AuthShell
      tone="wine"
      eyebrow="Nachoman apresenta"
      title="Clube da Lucha"
      text="Escaneie o QR das peças, complete coleções e suba no ranking."
      chips={["Coleções", "Insígnias", "Ranking", "Recompensas"]}
      heading="Entrar no clube"
      intro={<>Sem senha: {introMethods()}. Primeira vez? A gente cria sua conta.</>}
      footer={
        <>
          Ao entrar, você aceita o{" "}
          <Link href="/regulamento" className="font-bold text-wine underline-offset-2 hover:underline">
            regulamento do clube
          </Link>
          .
        </>
      }
    >
      <Suspense fallback={<div className="card h-56 animate-pulse" />}>
        <LoginBox searchParams={searchParams} />
      </Suspense>
    </AuthShell>
  );
}

async function LoginBox({ searchParams }: { searchParams: PageProps<"/entrar">["searchParams"] }) {
  const sp = await searchParams;
  const next = safeNext(sp.next);
  const error = typeof sp.erro === "string" ? ERRORS[sp.erro] : undefined;
  const google = googleLoginEnabled();
  const email = emailLoginEnabled();
  return (
    <div className="card p-6">
      {error && (
        <p role="alert" className="mb-4 rounded-xl bg-wine/10 px-3 py-2 text-sm font-bold text-wine">
          {error}
        </p>
      )}
      {google && (
        <a href={`/auth/google?next=${encodeURIComponent(next)}`} className="btn btn-light w-full">
          <GoogleIcon /> Continuar com Google
        </a>
      )}
      {google && email && (
        <div className="my-5 flex items-center gap-3 text-sm text-muted">
          <span className="h-px flex-1 bg-line" /> ou <span className="h-px flex-1 bg-line" />
        </div>
      )}
      {email && <LoginForm next={next} />}
      {!google && !email && (
        <p className="text-center text-sm text-muted">O login está em manutenção. Volte daqui a pouco.</p>
      )}
    </div>
  );
}

function introMethods() {
  const google = googleLoginEnabled();
  const email = emailLoginEnabled();
  if (google && email) return "use o Google ou receba um link no seu e-mail";
  if (google) return "entre com sua conta Google";
  return "receba um link no seu e-mail";
}

function GoogleIcon() {
  return (
    <svg viewBox="0 0 48 48" className="size-5" aria-hidden="true">
      <path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z" />
      <path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z" />
      <path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-7.9l-6.5 5C9.5 39.6 16.2 44 24 44z" />
      <path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z" />
    </svg>
  );
}
