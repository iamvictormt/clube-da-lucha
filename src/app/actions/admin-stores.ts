"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import bcrypt from "bcryptjs";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/admin";
import { audit } from "@/lib/audit";
import { USERNAME_RE, normalizeUsername } from "@/lib/store";
import { cancelPurchase } from "@/lib/store-ops";
import type { AdminState } from "./admin";

const str = (f: FormData, k: string) => String(f.get(k) ?? "").trim();

export async function createStore(_: AdminState, f: FormData): Promise<AdminState> {
  const admin = await requireAdmin();
  const name = str(f, "name");
  if (name.length < 2) return { error: "Dê um nome à loja." };
  const s = await db.store.create({ data: { name, city: str(f, "city"), address: str(f, "address") } });
  await audit(admin.id, "criou loja", "store", s.id, { name });
  revalidatePath("/admin/lojas");
  return { ok: `${name} criada. Agora cadastre o gerente dela.` };
}

export async function updateStore(_: AdminState, f: FormData): Promise<AdminState> {
  const admin = await requireAdmin();
  const id = str(f, "id");
  const name = str(f, "name");
  if (name.length < 2) return { error: "Dê um nome à loja." };
  const before = await db.store.findUnique({ where: { id } });
  if (!before) return { error: "Loja não encontrada." };
  const active = f.get("active") === "on";
  await db.store.update({ where: { id }, data: { name, city: str(f, "city"), address: str(f, "address"), active } });
  if (before.active !== active) await audit(admin.id, active ? "reativou loja" : "desativou loja", "store", id, { name });
  revalidatePath("/admin/lojas");
  revalidatePath(`/admin/lojas/${id}`);
  return { ok: active ? "Loja salva." : "Loja salva. Ninguém dela consegue entrar enquanto estiver desativada." };
}

export async function createStoreUser(_: AdminState, f: FormData): Promise<AdminState> {
  const admin = await requireAdmin();
  const storeId = str(f, "storeId");
  const role = str(f, "role") === "SELLER" ? "SELLER" : "MANAGER";
  const name = str(f, "name");
  const username = normalizeUsername(str(f, "username"));
  const password = String(f.get("password") ?? "");
  if (!(await db.store.findUnique({ where: { id: storeId } }))) return { error: "Loja não encontrada." };
  if (name.length < 2) return { error: "Escreva o nome da pessoa." };
  if (!USERNAME_RE.test(username)) return { error: "Usuário: 3 a 30 caracteres, só letras minúsculas, números, ponto ou traço (ex.: maria.gerente)." };
  if (password.length < 8) return { error: "A senha precisa ter pelo menos 8 caracteres." };
  if (await db.storeUser.findUnique({ where: { username } })) return { error: "Esse usuário já existe. Escolha outro." };
  const u = await db.storeUser.create({ data: { storeId, name, username, role, passwordHash: await bcrypt.hash(password, 10) } });
  await audit(admin.id, role === "MANAGER" ? "cadastrou gerente de loja" : "cadastrou vendedor", "storeUser", u.id, { username, storeId });
  revalidatePath(`/admin/lojas/${storeId}`);
  revalidatePath("/admin/lojas");
  return { ok: `${name} cadastrado. Passe o usuário e a senha pessoalmente.` };
}

export async function updateStoreUser(_: AdminState, f: FormData): Promise<AdminState> {
  const admin = await requireAdmin();
  const u = await db.storeUser.findUnique({ where: { id: str(f, "id") } });
  if (!u) return { error: "Essa pessoa não existe mais." };
  const name = str(f, "name");
  const role = str(f, "role") === "SELLER" ? "SELLER" : "MANAGER";
  const password = String(f.get("password") ?? "");
  if (name.length < 2) return { error: "Escreva o nome da pessoa." };
  if (password && password.length < 8) return { error: "A nova senha precisa ter pelo menos 8 caracteres." };
  await db.storeUser.update({
    where: { id: u.id },
    data: { name, role, ...(password ? { passwordHash: await bcrypt.hash(password, 10) } : {}) },
  });
  await audit(admin.id, password ? "alterou acesso da loja e a senha" : "alterou acesso da loja", "storeUser", u.id, { username: u.username, role });
  revalidatePath(`/admin/lojas/${u.storeId}`);
  revalidatePath("/admin/lojas");
  return { ok: password ? "Salvo. Passe a senha nova pessoalmente." : "Salvo." };
}

export async function toggleStoreUser(f: FormData) {
  const admin = await requireAdmin();
  const u = await db.storeUser.findUnique({ where: { id: str(f, "id") } });
  if (!u) return;
  await db.storeUser.update({ where: { id: u.id }, data: { active: !u.active } });
  await audit(admin.id, u.active ? "desativou acesso da loja" : "reativou acesso da loja", "storeUser", u.id, { username: u.username });
  revalidatePath(`/admin/lojas/${u.storeId}`);
  revalidatePath("/admin/lojas");
}

/** Atividade de alguém da loja: vendas lançadas, estornos, prêmios validados e ações registradas. */
async function storeUserActivity(where: { id: string } | { storeId: string }) {
  const users = await db.storeUser.findMany({
    where,
    select: { _count: { select: { transactions: true, canceledTx: true, validatedRewards: true, logs: true } } },
  });
  return users.reduce((s, u) => s + u._count.transactions + u._count.canceledTx + u._count.validatedRewards + u._count.logs, 0);
}

/** Só loja sem nenhum movimento (criada por engano, por exemplo). Com histórico, desative. */
export async function deleteStore(_: AdminState, f: FormData): Promise<AdminState> {
  const admin = await requireAdmin();
  const id = str(f, "id");
  const store = await db.store.findUnique({ where: { id }, include: { _count: { select: { transactions: true, redemptions: true, users: true } } } });
  if (!store) return { error: "Essa loja não existe mais." };
  if (store._count.transactions + store._count.redemptions > 0 || (await storeUserActivity({ storeId: id })) > 0) {
    return { error: "Não dá para excluir: a loja já tem lançamentos ou resgates, que ficam no histórico dos clientes. Desative a loja." };
  }
  await db.$transaction([db.storeUser.deleteMany({ where: { storeId: id } }), db.store.delete({ where: { id } })]);
  await audit(admin.id, "excluiu loja", "store", id, { name: store.name, acessos: store._count.users });
  revalidatePath("/admin/lojas");
  redirect("/admin/lojas");
}

export async function deleteStoreUser(_: AdminState, f: FormData): Promise<AdminState> {
  const admin = await requireAdmin();
  const id = str(f, "id");
  const u = await db.storeUser.findUnique({ where: { id } });
  if (!u) return { error: "Essa pessoa não existe mais." };
  if ((await storeUserActivity({ id })) > 0) {
    return { error: "Não dá para excluir: essa pessoa já lançou ou validou algo na loja. Desative o acesso." };
  }
  await db.storeUser.delete({ where: { id } });
  await audit(admin.id, "excluiu acesso da loja", "storeUser", id, { username: u.username, storeId: u.storeId });
  revalidatePath(`/admin/lojas/${u.storeId}`);
  revalidatePath("/admin/lojas");
  return { ok: `${u.name} excluído.` };
}

export async function adminUndoPurchase(_: AdminState, f: FormData): Promise<AdminState> {
  const admin = await requireAdmin();
  const txId = str(f, "txId");
  const r = await cancelPurchase(txId, { kind: "admin", id: admin.id });
  if ("error" in r) return { error: r.error };
  await audit(admin.id, "desfez lançamento", r.targetType, r.targetId, { txId, points: r.points, name: r.name });
  revalidatePath("/admin/lojas", "layout");
  return { ok: `Desfeito: −${r.points} pontos de ${r.name}.` };
}
