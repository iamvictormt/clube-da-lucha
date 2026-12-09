import { NextResponse, type NextRequest } from "next/server";
import { COOKIES } from "@/lib/session";

export function GET(request: NextRequest) {
  const res = NextResponse.redirect(new URL("/loja/entrar", request.url));
  res.cookies.delete(COOKIES.store);
  return res;
}
