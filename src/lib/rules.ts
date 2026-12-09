// Regras do clube num só lugar, para ajustar sem caçar pelo código.
// Pontos por real: ajustável no admin (src/lib/club-settings.ts).
export const WELCOME_BONUS = 50; // pontos de boas-vindas no cadastro
export const REDEMPTION_VALID_HOURS = 24; // tempo para usar o código no caixa

export function pointsForAmount(amountCents: number, pointsPerReal: number) {
  return Math.floor((amountCents * pointsPerReal) / 100);
}
