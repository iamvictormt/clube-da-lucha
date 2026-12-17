import { NextResponse, type NextRequest } from "next/server";
import { googleRedirectUri } from "@/lib/login-methods";
import { COOKIES } from "@/lib/session";
import { finishIdentity } from "@/lib/login";

export async function GET(request: NextRequest) {
  const fail = () => NextResponse.redirect(new URL("/entrar?erro=google", request.url));
  const params = request.nextUrl.searchParams;
  let saved: { state: string; verifier: string; next: string };
  try {
    saved = JSON.parse(request.cookies.get(COOKIES.oauth)?.value ?? "");
  } catch {
    return fail();
  }
  if (!params.get("code") || params.get("state") !== saved.state) return fail();

  const tokenRes = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      code: params.get("code")!,
      client_id: process.env.GOOGLE_CLIENT_ID!,
      client_secret: process.env.GOOGLE_CLIENT_SECRET!,
      redirect_uri: googleRedirectUri(request.url),
      grant_type: "authorization_code",
      code_verifier: saved.verifier,
    }),
  });
  if (!tokenRes.ok) return fail();
  const { access_token } = (await tokenRes.json()) as { access_token: string };

  const infoRes = await fetch("https://openidconnect.googleapis.com/v1/userinfo", {
    headers: { Authorization: `Bearer ${access_token}` },
  });
  if (!infoRes.ok) return fail();
  const info = (await infoRes.json()) as { sub: string; email: string; email_verified: boolean; name?: string };
  if (!info.email || !info.email_verified) return fail();

  const to = await finishIdentity({ email: info.email, googleId: info.sub, name: info.name, next: saved.next });
  const res = NextResponse.redirect(new URL(to, request.url));
  res.cookies.delete({ name: COOKIES.oauth, path: "/auth/google" });
  return res;
}
