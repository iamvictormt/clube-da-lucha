// Regras do clube num só lugar, para ajustar sem caçar pelo código.
export const POINTS_PER_REAL = 1; // R$ 1,00 gasto = 1 ponto
export const WELCOME_BONUS = 50; // pontos de boas-vindas no cadastro
export const REDEMPTION_VALID_HOURS = 24; // tempo para usar o código no caixa

export function pointsForAmount(amountCents: number) {
  return Math.floor((amountCents / 100) * POINTS_PER_REAL);
}
