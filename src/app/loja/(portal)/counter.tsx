"use client";

import { ConfirmDialog } from "@/components/confirm-dialog";
import { useActionState, useState } from "react";
import {
  createPreMemberAction,
  creditAction,
  lookupCpf,
  undoAction,
} from "@/app/actions/store";
import { MaskedInput } from "@/components/controls";
import { cpfMask } from "@/lib/masks";
import type { Holder } from "@/lib/store-ops";
import { Avatar } from "@/components/brand";
import { formatMoney, formatPoints } from "@/lib/format";

/** Lançamento em três passos: achar o sócio → valor → pronto (com desfazer). */
export function Counter(props: { pointsPerReal: number; undoMinutes: number }) {
  const [round, setRound] = useState(0);
  return <Flow key={round} {...props} restart={() => setRound((r) => r + 1)} />;
}

function Flow({
  pointsPerReal,
  undoMinutes,
  restart,
}: {
  pointsPerReal: number;
  undoMinutes: number;
  restart: () => void;
}) {
  const [found, find, finding] = useActionState(lookupCpf, undefined);
  const [created, create, creating] = useActionState(
    createPreMemberAction,
    undefined,
  );
  const [cpf, setCpf] = useState("");
  const holder = created?.holder ?? found?.holder ?? null;
  const newCpf = created?.newCpf ?? found?.newCpf ?? null;

  if (holder)
    return (
      <Amount
        member={holder}
        pointsPerReal={pointsPerReal}
        undoMinutes={undoMinutes}
        restart={restart}
        change={restart}
      />
    );

  if (newCpf) {
    return (
      <form action={create} className="card space-y-4 p-5 sm:p-6">
        <Step n={1} title="CPF ainda sem cadastro" />
        <p className="rounded-2xl bg-mustard/20 px-4 py-3 text-sm">
          Sem problema: crie um pré-cadastro só com o nome. Os pontos ficam
          guardados no CPF <strong>{cpfMask(newCpf)}</strong> e aparecem quando
          a pessoa entrar no app pela primeira vez.
        </p>
        <input type="hidden" name="cpf" value={newCpf} />
        <label className="block">
          <span className="mb-1.5 block text-sm font-bold">
            Nome do cliente
          </span>
          <input
            name="name"
            className="field text-lg"
            autoComplete="off"
            placeholder="Como a pessoa se chama?"
            autoFocus
            required
            minLength={2}
            maxLength={60}
          />
        </label>
        {created?.error && <Alert>{created.error}</Alert>}
        <div className="flex gap-2">
          <button type="button" onClick={restart} className="btn btn-light">
            Voltar
          </button>
          <button
            type="submit"
            disabled={creating}
            className="btn btn-forest flex-1"
          >
            {creating ? "Criando…" : "Criar e continuar"}
          </button>
        </div>
      </form>
    );
  }

  return (
    <form action={find} className="card space-y-4 p-5 sm:p-6">
      <Step n={1} title="Qual o CPF do cliente?" />
      <label className="block">
        <span className="sr-only">CPF do cliente</span>
        <MaskedInput
          id="cpf-balcao"
          name="cpf"
          mask="cpf"
          onValueChange={setCpf}
          className="field py-4 text-center font-mono text-2xl font-bold tracking-wider"
          autoFocus
          required
        />
      </label>
      {found?.error && <Alert>{found.error}</Alert>}
      <button
        type="submit"
        disabled={finding || cpf.replace(/\D/g, "").length !== 11}
        className="btn btn-forest w-full"
      >
        {finding ? "Buscando…" : "Continuar"}
      </button>
    </form>
  );
}

function Amount({
  member,
  pointsPerReal,
  undoMinutes,
  restart,
  change,
}: {
  member: Holder;
  pointsPerReal: number;
  undoMinutes: number;
  restart: () => void;
  change: () => void;
}) {
  const [state, credit, pending] = useActionState(creditAction, undefined);
  const [raw, setRaw] = useState("");
  const cents = Math.round(
    Number(raw.replace(/\./g, "").replace(",", ".")) * 100,
  );
  const preview =
    Number.isFinite(cents) && cents > 0
      ? Math.floor((cents / 100) * pointsPerReal)
      : 0;

  if (state?.done) {
    return (
      <Done done={state.done} undoMinutes={undoMinutes} restart={restart} />
    );
  }
  return (
    <div className="space-y-4">
      <MemberCard
        member={member}
        action={
          <button
            type="button"
            onClick={change}
            className="btn btn-light btn-sm"
          >
            Trocar
          </button>
        }
      />
      <form action={credit} className="card space-y-4 p-5 sm:p-6">
        <Step n={2} title="Valor da compra" />
        <input type="hidden" name="kind" value={member.kind} />
        <input type="hidden" name="holderId" value={member.id} />
        <label className="block">
          <span className="sr-only">Valor da compra em reais</span>
          <span className="relative block">
            <span className="pointer-events-none absolute inset-y-0 left-4 grid place-items-center text-2xl font-black text-muted">
              R$
            </span>
            <input
              name="amount"
              value={raw}
              onChange={(e) => setRaw(e.target.value.replace(/[^\d.,]/g, ""))}
              className="field py-4 pl-14 text-3xl font-black tracking-tight"
              inputMode="decimal"
              placeholder="0,00"
              autoComplete="off"
              autoFocus
              required
            />
          </span>
        </label>
        <p className="rounded-2xl bg-mustard/25 px-4 py-3 text-center">
          <span className="text-sm font-bold text-forest/70">
            {member.name} vai ganhar
          </span>
          <span className="block text-3xl font-black text-forest">
            {formatPoints(preview)} pontos
          </span>
        </p>
        {state?.error && <Alert>{state.error}</Alert>}
        <button
          type="submit"
          disabled={pending || preview <= 0}
          className="btn btn-wine w-full text-lg"
        >
          {pending
            ? "Lançando…"
            : preview > 0
              ? `Lançar ${formatPoints(preview)} pontos`
              : "Digite o valor"}
        </button>
      </form>
    </div>
  );
}

function Done({
  done,
  undoMinutes,
  restart,
}: {
  done: NonNullable<NonNullable<Parameters<typeof creditAction>[0]>["done"]>;
  undoMinutes: number;
  restart: () => void;
}) {
  const [undo, undoIt, undoing] = useActionState(undoAction, undefined);
  if (undo?.ok) {
    return (
      <div className="card space-y-4 p-6 text-center">
        <p className="text-2xl font-black">Pronto, desfeito</p>
        <p className="text-muted">{undo.ok}</p>
        <button
          type="button"
          onClick={restart}
          className="btn btn-forest w-full"
        >
          Novo lançamento
        </button>
      </div>
    );
  }
  return (
    <div className="card overflow-hidden text-center">
      <div className="bg-leaf px-6 py-7 text-cream">
        <p className="text-sm font-bold uppercase tracking-[0.18em] text-mustard">
          Pontos lançados
        </p>
        <p className="mt-1 text-5xl font-black tracking-tight">
          +{formatPoints(done.points)}
        </p>
        <p className="mt-1 text-cream/85">
          para <strong className="text-cream">{done.name}</strong> · compra de{" "}
          {formatMoney(done.amountCents)}
        </p>
        {done.pre && (
          <p className="mt-2 text-sm text-cream/80">
            Ficam guardados no CPF até a pessoa entrar no app.
          </p>
        )}
      </div>
      <div className="space-y-3 p-5 sm:p-6">
        <p className="text-sm text-muted">
          Novo saldo:{" "}
          <strong className="text-forest">
            {formatPoints(done.balance)} pontos
          </strong>
        </p>
        {undo?.error && <Alert>{undo.error}</Alert>}
        <button
          type="button"
          onClick={restart}
          className="btn btn-forest w-full"
        >
          Novo lançamento
        </button>
        <ConfirmDialog
          title="Desfazer este lançamento?"
          description={
            <>
              Os <strong className="text-forest">{formatPoints(done.points)} pontos</strong> saem do saldo de{" "}
              <strong className="text-forest">{done.name}</strong>. Se o valor estava errado, lance de novo depois.
            </>
          }
          confirmLabel="Sim, desfazer"
          action={undoIt}
          fields={{ txId: done.txId }}
          pending={undoing}
          trigger={(open) => (
            <button
              type="button"
              onClick={open}
              disabled={undoing}
              className="btn btn-outline btn-sm w-full"
            >
              {undoing ? "Desfazendo…" : "Lancei errado, desfazer"}
            </button>
          )}
        />
        <p className="text-xs text-muted">
          Dá para desfazer em até {undoMinutes} minutos. Depois, só o gerente.
        </p>
      </div>
    </div>
  );
}

function MemberCard({
  member,
  action,
}: {
  member: Holder;
  action: React.ReactNode;
}) {
  return (
    <div className="card flex items-center gap-3 p-4">
      <Avatar src={member.photo} size={56} />
      <div className="min-w-0 flex-1">
        <p className="truncate text-xl font-black tracking-tight">
          {member.name}
        </p>
        <p className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-muted">
          <span
            className={`rounded-full px-2 py-0.5 text-xs font-bold ${member.kind === "pre" ? "bg-mustard/30 text-forest" : "bg-leaf/15 text-leaf"}`}
          >
            {member.kind === "pre" ? "Pré-cadastro" : "Sócio"}
          </span>
          <span className="whitespace-nowrap">
            {formatPoints(member.points)} pontos
          </span>
        </p>
      </div>
      {action}
    </div>
  );
}

function Step({ n, title }: { n: number; title: string }) {
  return (
    <p className="flex items-center gap-2.5 text-lg font-black tracking-tight">
      <span className="grid size-7 place-items-center rounded-full bg-forest text-sm text-cream">
        {n}
      </span>
      {title}
    </p>
  );
}

function Alert({ children }: { children: React.ReactNode }) {
  return (
    <p
      role="alert"
      className="rounded-xl bg-wine/10 px-3 py-2 text-sm font-bold text-wine"
    >
      {children}
    </p>
  );
}
