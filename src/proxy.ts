import { NextResponse, type NextRequest } from "next/server";

// Checagem otimista (só a presença do cookie). A validação de verdade acontece no servidor.
export function proxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl;
  const hasSession = request.cookies.has("lucha_session");

  // Quem já é sócio pula a apresentação.
  if (pathname === "/" && hasSession) return NextResponse.redirect(new URL("/app", request.url));
  if (pathname.startsWith("/app") && !hasSession) {
    const url = new URL("/entrar", request.url);
    url.searchParams.set("next", pathname + search);
    return NextResponse.redirect(url);
  }
  if (pathname === "/entrar" && hasSession) {
    const next = request.nextUrl.searchParams.get("next") ?? "";
    const safe = next.startsWith("/") && !next.startsWith("//") && !next.startsWith("/\\") ? next : "/app";
    return NextResponse.redirect(new URL(safe, request.url));
  }
  if (pathname.startsWith("/admin") && pathname !== "/admin/entrar" && !request.cookies.has("lucha_admin")) {
    return NextResponse.redirect(new URL("/admin/entrar", request.url));
  }
  if (pathname.startsWith("/loja") && pathname !== "/loja/entrar" && pathname !== "/loja/sair" && !request.cookies.has("lucha_loja")) {
    return NextResponse.redirect(new URL("/loja/entrar", request.url));
  }
  return NextResponse.next();
}

export const config = {
  matcher: ["/", "/app/:path*", "/entrar", "/admin/:path*", "/loja/:path*"],
};
