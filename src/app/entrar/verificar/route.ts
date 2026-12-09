import { NextResponse, type NextRequest } from "next/server";
import { db } from "@/lib/db";
import { finishIdentity, hashToken } from "@/lib/login";

export async function GET(request: NextRequest) {
  const token = request.nextUrl.searchParams.get("token") ?? "";
  const fail = (motivo: string) => NextResponse.redirect(new URL(`/entrar?erro=${motivo}`, request.url));
  if (!token) return fail("link");

  const record = await db.loginToken.findUnique({ where: { tokenHash: hashToken(token) } });
  if (!record || record.usedAt) return fail("link");
  if (record.expiresAt < new Date()) return fail("expirado");

  // Marca como usado só se ninguém usou antes (dois cliques ao mesmo tempo).
  const { count } = await db.loginToken.updateMany({ where: { id: record.id, usedAt: null }, data: { usedAt: new Date() } });
  if (count === 0) return fail("link");

  const to = await finishIdentity({ email: record.email, next: record.next });
  return NextResponse.redirect(new URL(to, request.url));
}
