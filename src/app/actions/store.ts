"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import bcrypt from "bcryptjs";
import { db } from "@/lib/db";
import { rateLimit } from "@/lib/rate-limit";
import { createStoreSession, deleteStoreSession } from "@/lib/session";
import { storeAudit } from "@/lib/audit";
import { USERNAME_RE, normalizeUsername, requireStoreUser } from "@/lib/store";
import { cancelPurchase, cpfOk, createPreMember, creditPurchase, findByCpf, parseAmount, validateRewardCode, type Holder } from "@/lib/store-ops";

const str = (f: FormData, k: string) => String(f.get(k) ?? "").trim();

// ───────────── Entrar / sair ─────────────

export type StoreLoginState = { error?: string; username?: string } | undefined;

export async function storeLogin(_: StoreLoginState, f: FormData): Promise<StoreLoginState> {
  const username = normalizeUsername(str(f, "username"));
  const password = String(f.get("password") ?? "");
  const ip = (await headers()).get("x-forwarded-for")?.split(",")[0] ?? "local";
  if (!rateLimit(`loja:${username}`, 8, 15 * 60_000) || !rateLimit(`loja-ip:${ip}`, 40, 15 * 60_000)) {
    return { error: "Muitas tentativas. Espere 15 minutos.", username };
  }
  const u = await db.storeUser.findUnique({ where: { username }, include: { store: { select: { active: true } } } });
  const ok = u?.active && u.store.active && (await bcrypt.compare(password, u.passwordHash));
  if (!ok) return { error: "Usuário ou senha incorretos.", username };
  await createStoreSession(u.id);
  redirect("/loja");
}

export async function storeLogout() {
  await deleteStoreSession();
  redirect("/loja/entrar");
}

// ───────────── Balcão ─────────────

export type LookupState = { error?: string; holder?: Holder; newCpf?: string } | undefined;

/** Passo 1: achar pelo CPF. Sem conta → pede o nome para criar o pré-cadastro. */
export async function lookupCpf(_: LookupState, f: FormData): Promise<LookupState> {
  const me = await requireStoreUser();
  if (!rateLimit(`loja-busca:${me.id}`, 60, 60_000)) return { error: "Muitas buscas seguidas. Espere um minuto." };
  const cpf = str(f, "cpf");
  if (!cpfOk(cpf)) return { error: "CPF inválido. Confira os 11 números." };
  const holder = await findByCpf(cpf);
  return holder ? { holder } : { newCpf: cpf };
}

export async function createPreMemberAction(_: LookupState, f: FormData): Promise<LookupState> {
  const me = await requireStoreUser();
  const r = await createPreMember({ cpf: str(f, "cpf"), name: str(f, "name"), storeId: me.storeId, storeUserId: me.id });
  if ("error" in r) return { error: r.error, newCpf: str(f, "cpf") };
  return { holder: r };
}

export type CreditState = { error?: string; done?: { txId: string; points: number; balance: number; name: string; amountCents: number; pre: boolean } } | undefined;

export async function creditAction(_: CreditState, f: FormData): Promise<CreditState> {
  const me = await requireStoreUser();
  const amountCents = parseAmount(str(f, "amount"));
  if (!amountCents) return { error: "Valor inválido. Use o formato 87,90 (até R$ 5.000)." };
  const kind = str(f, "kind") === "pre" ? "pre" : "customer";
  const holderId = str(f, "holderId");
  const exists = kind === "pre" ? await db.preMember.findUnique({ where: { id: holderId }, select: { id: true } }) : await db.customer.findUnique({ where: { id: holderId }, select: { id: true } });
  if (!exists) return { error: "Cliente não encontrado. Busque o CPF de novo." };
  const r = await creditPurchase({ kind, holderId, amountCents, storeId: me.storeId, storeUserId: me.id });
  if ("error" in r) return { error: r.error };
  revalidatePath("/loja/historico");
  return { done: { txId: r.txId, points: r.points, balance: r.balance, name: r.name, amountCents, pre: kind === "pre" } };
}

export type SimpleState = { error?: string; ok?: string } | undefined;

export async function undoAction(_: SimpleState, f: FormData): Promise<SimpleState> {
  const me = await requireStoreUser();
  const r = await cancelPurchase(str(f, "txId"), { kind: me.role === "MANAGER" ? "manager" : "seller", id: me.id, storeId: me.storeId });
  if ("error" in r) return { error: r.error };
  await storeAudit(me.id, "desfez lançamento", r.targetType, r.targetId, { txId: str(f, "txId"), points: r.points, name: r.name });
  revalidatePath("/loja/historico");
  return { ok: `Lançamento desfeito: −${r.points} pontos de ${r.name}.` };
}

export async function validateAction(_: SimpleState, f: FormData): Promise<SimpleState> {
  const me = await requireStoreUser();
  if (!rateLimit(`loja-premio:${me.id}`, 30, 60_000)) return { error: "Muitas tentativas seguidas. Espere um minuto." };
  const r = await validateRewardCode({ code: str(f, "code"), storeId: me.storeId, storeUserId: me.id });
  if ("error" in r) return { error: r.error };
  return { ok: `Entregar ${r.reward} para ${r.nickname}.` };
}

// ───────────── Equipe da loja (gerente) ─────────────

export async function createSeller(_: SimpleState, f: FormData): Promise<SimpleState> {
  const me = await requireStoreUser({ managerOnly: true });
  const name = str(f, "name");
  const username = normalizeUsername(str(f, "username"));
  const password = String(f.get("password") ?? "");
  if (name.length < 2) return { error: "Escreva o nome do vendedor." };
  if (!USERNAME_RE.test(username)) return { error: "Usuário: 3 a 30 caracteres, só letras minúsculas, números, ponto ou traço (ex.: joao.centro)." };
  if (password.length < 8) return { error: "A senha precisa ter pelo menos 8 caracteres." };
  if (await db.storeUser.findUnique({ where: { username } })) return { error: "Esse usuário já existe. Escolha outro." };
  const u = await db.storeUser.create({
    data: { storeId: me.storeId, name, username, role: "SELLER", passwordHash: await bcrypt.hash(password, 10) },
  });
  await storeAudit(me.id, "cadastrou vendedor", "storeUser", u.id, { username });
  revalidatePath("/loja/equipe");
  return { ok: `${name} cadastrado. Passe o usuário e a senha pessoalmente.` };
}

/** Gerente ativa/desativa ou troca a senha de um vendedor da própria loja. */
export async function manageSeller(_: SimpleState, f: FormData): Promise<SimpleState> {
  const me = await requireStoreUser({ managerOnly: true });
  const u = await db.storeUser.findFirst({ where: { id: str(f, "id"), storeId: me.storeId, role: "SELLER" } });
  if (!u) return { error: "Vendedor não encontrado." };
  if (str(f, "op") === "toggle") {
    await db.storeUser.update({ where: { id: u.id }, data: { active: !u.active } });
    await storeAudit(me.id, u.active ? "desativou vendedor" : "reativou vendedor", "storeUser", u.id, { username: u.username });
    revalidatePath("/loja/equipe");
    return { ok: u.active ? `${u.name} não entra mais.` : `${u.name} pode entrar de novo.` };
  }
  const password = String(f.get("password") ?? "");
  if (password.length < 8) return { error: "A nova senha precisa ter pelo menos 8 caracteres." };
  await db.storeUser.update({ where: { id: u.id }, data: { passwordHash: await bcrypt.hash(password, 10) } });
  await storeAudit(me.id, "trocou senha de vendedor", "storeUser", u.id, { username: u.username });
  return { ok: `Senha de ${u.name} trocada.` };
}
