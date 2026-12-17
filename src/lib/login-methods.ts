import "server-only";

/** Login com Google: liga quando há GOOGLE_CLIENT_ID. */
export const googleLoginEnabled = () => !!process.env.GOOGLE_CLIENT_ID;

/**
 * Login por link no e-mail: em produção só existe com um provedor de e-mail (RESEND_API_KEY).
 * Em desenvolvimento fica sempre ligado (o link aparece na tela para testar).
 */
export const emailLoginEnabled = () =>
  !!process.env.RESEND_API_KEY || process.env.NODE_ENV !== "production";

/** Endereço de volta do Google. Usa APP_URL; sem ela, o endereço por onde a pessoa chegou. */
export function googleRedirectUri(requestUrl: string) {
  const base = (process.env.APP_URL || new URL(requestUrl).origin).replace(/\/+$/, "");
  return `${base}/auth/google/callback`;
}
