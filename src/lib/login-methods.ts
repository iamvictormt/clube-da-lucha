import "server-only";

/** Login com Google: liga quando há GOOGLE_CLIENT_ID. */
export const googleLoginEnabled = () => !!process.env.GOOGLE_CLIENT_ID;

/**
 * Login por link no e-mail: em produção só existe com um provedor de e-mail (RESEND_API_KEY).
 * Em desenvolvimento fica sempre ligado (o link aparece na tela para testar).
 */
export const emailLoginEnabled = () =>
  !!process.env.RESEND_API_KEY || process.env.NODE_ENV !== "production";
