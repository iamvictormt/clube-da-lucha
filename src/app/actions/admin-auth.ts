"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import bcrypt from "bcryptjs";
import { db } from "@/lib/db";
import { rateLimit } from "@/lib/rate-limit";
import { createAdminSession, deleteAdminSession } from "@/lib/session";

export type AdminLoginState = { error?: string; email?: string } | undefined;

export async function adminLogin(_: AdminLoginState, formData: FormData): Promise<AdminLoginState> {
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  const password = String(formData.get("password") ?? "");
  const ip = (await headers()).get("x-forwarded-for")?.split(",")[0] ?? "local";
  if (!rateLimit(`admin:${email}`, 8, 15 * 60_000) || !rateLimit(`admin-ip:${ip}`, 30, 15 * 60_000)) {
    return { error: "Muitas tentativas. Espere 15 minutos.", email };
  }
  const admin = await db.adminUser.findUnique({ where: { email } });
  const ok = admin?.active && (await bcrypt.compare(password, admin.passwordHash));
  if (!ok) return { error: "E-mail ou senha incorretos.", email };
  await createAdminSession(admin.id);
  redirect("/admin");
}

export async function adminLogout() {
  await deleteAdminSession();
  redirect("/admin/entrar");
}
