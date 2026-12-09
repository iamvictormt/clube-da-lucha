/** Aceita só caminhos internos, para o "voltar de onde veio" não virar redirecionamento aberto. */
export function safeNext(next: unknown, fallback = "/app") {
  if (typeof next !== "string") return fallback;
  if (!next.startsWith("/") || next.startsWith("//") || next.startsWith("/\\")) return fallback;
  return next;
}
