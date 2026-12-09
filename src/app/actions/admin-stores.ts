"use server";

import { revalidatePath } from "next/cache";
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

export async function manageStoreUser(_: AdminState, f: FormData): Promise<AdminState> {
  const admin = await requireAdmin();
  const u = await db.storeUser.findUnique({ where: { id: str(f, "id") } });
  if (!u) return { error: "Pessoa não encontrada." };
  if (str(f, "op") === "toggle") {
    await db.storeUser.update({ where: { id: u.id }, data: { active: !u.active } });
    await audit(admin.id, u.active ? "desativou acesso da loja" : "reativou acesso da loja", "storeUser", u.id, { username: u.username });
    revalidatePath(`/admin/lojas/${u.storeId}`);
    return { ok: u.active ? `${u.name} não entra mais.` : `${u.name} pode entrar de novo.` };
  }
  const password = String(f.get("password") ?? "");
  if (password.length < 8) return { error: "A nova senha precisa ter pelo menos 8 caracteres." };
  await db.storeUser.update({ where: { id: u.id }, data: { passwordHash: await bcrypt.hash(password, 10) } });
  await audit(admin.id, "trocou senha de acesso da loja", "storeUser", u.id, { username: u.username });
  return { ok: `Senha de ${u.name} trocada.` };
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
