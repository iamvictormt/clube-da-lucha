import { NextResponse, type NextRequest } from "next/server";

// Endereço que vai impresso no QR de cada peça. Leva ao registro (e ao login antes, se preciso).
export async function GET(request: NextRequest, ctx: RouteContext<"/p/[code]">) {
  const { code } = await ctx.params;
  const clean = code.replace(/[^A-Za-z0-9]/g, "").toUpperCase().slice(0, 16);
  return NextResponse.redirect(new URL(`/app/registrar/${clean}`, request.url));
}
