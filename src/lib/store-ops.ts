import "server-only";
import { db } from "./db";
import { isValidCpf, maskCpf, onlyDigits } from "./format";
import { getPointsPerReal } from "./club-settings";
import { pointsForAmount } from "./rules";
import { SELLER_UNDO_MINUTES } from "./store";
import { uploadUrl } from "./uploads";

/**
 * Regras do balcão, usadas pelo portal da loja e pelo painel do admin.
 * O cliente é achado só pelo CPF. Quem ainda não tem conta vira pré-cadastro (CPF + nome)
 * e guarda os pontos até terminar o cadastro no app.
 */

export type Holder = { kind: "customer" | "pre"; id: string; name: string; cpf: string; points: number; photo: string | null };

export async function findByCpf(raw: string): Promise<Holder | null> {
  const cpf = onlyDigits(raw);
  const [c, p] = await Promise.all([db.customer.findUnique({ where: { cpf } }), db.preMember.findUnique({ where: { cpf } })]);
  if (c) return { kind: "customer", id: c.id, name: c.nickname, cpf: maskCpf(cpf), points: c.points, photo: uploadUrl(c.photoPath) };
  if (p) return { kind: "pre", id: p.id, name: p.name, cpf: maskCpf(cpf), points: p.points, photo: null };
  return null;
}

export const cpfOk = (raw: string) => isValidCpf(onlyDigits(raw));

export async function createPreMember(input: { cpf: string; name: string; storeId: string; storeUserId: string }): Promise<Holder | { error: string }> {
  const cpf = onlyDigits(input.cpf);
  const name = input.name.trim().replace(/\s+/g, " ");
  if (!isValidCpf(cpf)) return { error: "CPF inválido." };
  if (name.length < 2) return { error: "Escreva o nome do cliente." };
  if (await db.customer.findUnique({ where: { cpf }, select: { id: true } })) return { error: "Esse CPF já tem conta. Busque de novo." };
  const p = await db.preMember.upsert({ where: { cpf }, update: {}, create: { cpf, name: name.slice(0, 60), storeId: input.storeId, createdById: input.storeUserId } });
  return { kind: "pre", id: p.id, name: p.name, cpf: maskCpf(cpf), points: p.points, photo: null };
}

/** Nome para mostrar num lançamento (sócio ou pré-cadastro). */
export const holderName = (t: { customer: { nickname: string } | null; preMember: { name: string } | null }) =>
  t.customer?.nickname ?? (t.preMember ? `${t.preMember.name} (pré-cadastro)` : "conta apagada");

/** "87,90" ou "1.234,56" → centavos. */
export function parseAmount(raw: string) {
  const cents = Math.round(Number(raw.trim().replace(/\./g, "").replace(",", ".")) * 100);
  return Number.isFinite(cents) && cents > 0 && cents <= 500_000 ? cents : null;
}

export async function creditPurchase(input: { kind: Holder["kind"]; holderId: string; amountCents: number; storeId: string; storeUserId: string }) {
  const points = pointsForAmount(input.amountCents, await getPointsPerReal());
  if (points <= 0) return { error: "Essa compra não chega a 1 ponto." } as const;
  const base = { storeId: input.storeId, storeUserId: input.storeUserId, type: "EARN" as const, points, amountCents: input.amountCents, description: "Compra na loja" };
  if (input.kind === "customer") {
    const [c, tx] = await db.$transaction([
      db.customer.update({ where: { id: input.holderId }, data: { points: { increment: points } }, select: { nickname: true, points: true } }),
      db.pointTransaction.create({ data: { ...base, customerId: input.holderId } }),
    ]);
    return { ok: true, points, balance: c.points, name: c.nickname, txId: tx.id } as const;
  }
  const [p, tx] = await db.$transaction([
    db.preMember.update({ where: { id: input.holderId }, data: { points: { increment: points } }, select: { name: true, points: true } }),
    db.pointTransaction.create({ data: { ...base, preMemberId: input.holderId } }),
  ]);
  return { ok: true, points, balance: p.points, name: p.name, txId: tx.id } as const;
}

export async function validateRewardCode(input: { code: string; storeId: string; storeUserId: string }) {
  const code = input.code.trim().toUpperCase();
  const r = await db.redemption.findUnique({ where: { code }, include: { reward: true, customer: { select: { nickname: true } } } });
  if (!r) return { error: "Código não encontrado." } as const;
  if (r.status !== "PENDING") return { error: `Esse código já está ${r.status === "USED" ? "usado" : r.status === "EXPIRED" ? "vencido" : "cancelado"}.` } as const;
  if (r.expiresAt < new Date()) return { error: "Código vencido." } as const;
  const { count } = await db.redemption.updateMany({
    where: { id: r.id, status: "PENDING" },
    data: { status: "USED", usedAt: new Date(), storeId: input.storeId, validatedById: input.storeUserId },
  });
  if (!count) return { error: "Esse código acabou de ser usado." } as const;
  return { ok: true, id: r.id, reward: r.reward.name, nickname: r.customer.nickname } as const;
}

/** Quem pode desfazer: vendedor (o próprio, até 15 min), gerente (qualquer um da loja) ou admin. */
export type Canceler = { kind: "seller" | "manager"; id: string; storeId: string } | { kind: "admin"; id: string };

export function canCancel(tx: { storeId: string | null; storeUserId: string | null; createdAt: Date; canceledAt: Date | null; type: string }, who: Canceler, now = Date.now()) {
  if (tx.canceledAt || tx.type !== "EARN") return false;
  if (who.kind === "admin") return true;
  if (tx.storeId !== who.storeId) return false;
  if (who.kind === "manager") return true;
  return tx.storeUserId === who.id && now - tx.createdAt.getTime() <= SELLER_UNDO_MINUTES * 60_000;
}

export async function cancelPurchase(txId: string, who: Canceler) {
  const tx = await db.pointTransaction.findUnique({ where: { id: txId }, include: { customer: { select: { nickname: true } }, preMember: { select: { name: true } } } });
  if (!tx || !canCancel(tx, who)) {
    return { error: who.kind === "seller" ? `Só dá para desfazer o seu lançamento em até ${SELLER_UNDO_MINUTES} minutos. Peça ao gerente.` : "Esse lançamento não pode ser desfeito." } as const;
  }
  const name = holderName(tx);
  // Tudo junto: só desfaz se ainda houver os pontos (sem deixar saldo negativo).
  const result = await db
    .$transaction(async (t) => {
      const where = { points: { gte: tx.points } };
      const data = { points: { decrement: tx.points } };
      const taken = tx.customerId
        ? await t.customer.updateMany({ where: { id: tx.customerId, ...where }, data })
        : await t.preMember.updateMany({ where: { id: tx.preMemberId ?? "", ...where }, data });
      if (!taken.count) return "sem-saldo" as const;
      const done = await t.pointTransaction.updateMany({
        where: { id: tx.id, canceledAt: null },
        data: { canceledAt: new Date(), ...(who.kind === "admin" ? { canceledByAdmin: who.id } : { canceledById: who.id }) },
      });
      if (!done.count) throw new Error("ja-desfeito");
      return "ok" as const;
    })
    .catch((e: Error) => (e.message === "ja-desfeito" ? ("ja-desfeito" as const) : Promise.reject(e)));
  if (result === "sem-saldo") return { error: `${name} já usou parte desses pontos. Fale com o administrador.` } as const;
  if (result === "ja-desfeito") return { error: "Esse lançamento já foi desfeito." } as const;
  return { ok: true, points: tx.points, name, targetType: tx.customerId ? "customer" : "preMember", targetId: tx.customerId ?? tx.preMemberId ?? "" } as const;
}

/**
 * Ao terminar o cadastro no app: se o CPF tinha pré-cadastro, os pontos e o histórico
 * passam para a conta nova. Roda dentro da mesma transação que cria a conta.
 */
export async function absorbPreMember(t: Pick<typeof db, "preMember" | "pointTransaction" | "customer">, cpf: string, customerId: string) {
  const pre = await t.preMember.findUnique({ where: { cpf } });
  if (!pre) return 0;
  await t.pointTransaction.updateMany({ where: { preMemberId: pre.id }, data: { customerId, preMemberId: null } });
  if (pre.points > 0) await t.customer.update({ where: { id: customerId }, data: { points: { increment: pre.points } } });
  await t.preMember.delete({ where: { id: pre.id } });
  return pre.points;
}
