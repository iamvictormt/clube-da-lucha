import { NextResponse, type NextRequest } from "next/server";
import { COOKIES } from "@/lib/session";
import { safeNext } from "@/lib/safe-next";

// Limpa uma sessão inválida (ex.: conta excluída) sem cair em loop com o proxy, mantendo o destino.
export function GET(request: NextRequest) {
  const url = new URL("/entrar", request.url);
  url.searchParams.set("next", safeNext(request.nextUrl.searchParams.get("next")));
  const res = NextResponse.redirect(url);
  res.cookies.delete(COOKIES.customer);
  return res;
}
