import "server-only";
import { cache } from "react";
import { redirect } from "next/navigation";
import { db } from "./db";
import { readStoreSession } from "./session";
import type { StoreRole } from "@/generated/prisma/enums";

export const STORE_ROLE_LABEL: Record<StoreRole, string> = { MANAGER: "Gerente", SELLER: "Vendedor" };

/** Quanto tempo o vendedor tem para desfazer o próprio lançamento. */
export const SELLER_UNDO_MINUTES = 15;

/** Usuário de login: minúsculo, letras, números, ponto, traço e sublinhado. */
export const USERNAME_RE = /^[a-z0-9][a-z0-9._-]{2,29}$/;
export const normalizeUsername = (v: string) => v.trim().toLowerCase();

export const getStoreUser = cache(async () => {
  const s = await readStoreSession();
  if (!s) return null;
  const u = await db.storeUser.findFirst({
    where: { id: s.storeUserId, active: true, store: { active: true } },
    select: { id: true, name: true, username: true, role: true, storeId: true, store: { select: { name: true, city: true } } },
  });
  return u;
});

/** Alguém da loja logado. Com `managerOnly`, só gerente. */
export async function requireStoreUser({ managerOnly = false } = {}) {
  const u = await getStoreUser();
  if (!u) redirect("/loja/sair");
  if (managerOnly && u.role !== "MANAGER") redirect("/loja");
  return u;
}
