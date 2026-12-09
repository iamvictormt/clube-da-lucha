import "server-only";
import { cache } from "react";
import { redirect } from "next/navigation";
import { db } from "./db";
import { readAdminSession } from "./session";
import type { AdminRole } from "@/generated/prisma/enums";

export const ROLE_LABEL: Record<AdminRole, string> = { ADMIN: "Administrador", MODERATOR: "Moderador" };

export const getAdmin = cache(async () => {
  const s = await readAdminSession();
  if (!s) return null;
  return db.adminUser.findFirst({ where: { id: s.adminId, active: true }, select: { id: true, name: true, email: true, role: true } });
});

/** Membro da equipe logado e com um dos papéis permitidos. */
export async function requireAdmin(roles: AdminRole[] = ["ADMIN"]) {
  const admin = await getAdmin();
  if (!admin) redirect("/admin/sair");
  if (admin.role !== "ADMIN" && !roles.includes(admin.role)) redirect("/admin?sem-permissao=1");
  return admin;
}

export { NAV, NAV_GROUPS, type NavIcon } from "./admin-nav";

export function canSee(role: AdminRole, roles: AdminRole[]) {
  return role === "ADMIN" || roles.includes(role);
}
