// Máscaras de digitação (rodam no navegador e no servidor). O servidor sempre limpa e valida de novo.

const digits = (v: string, max: number) => v.replace(/\D/g, "").slice(0, max);

/** 000.000.000-00 */
export function cpfMask(v: string) {
  const d = digits(v, 11);
  if (d.length <= 3) return d;
  if (d.length <= 6) return `${d.slice(0, 3)}.${d.slice(3)}`;
  if (d.length <= 9) return `${d.slice(0, 3)}.${d.slice(3, 6)}.${d.slice(6)}`;
  return `${d.slice(0, 3)}.${d.slice(3, 6)}.${d.slice(6, 9)}-${d.slice(9)}`;
}

/** (11) 91234-5678 ou (11) 1234-5678 */
export function phoneMask(v: string) {
  const d = digits(v, 11);
  if (d.length === 0) return "";
  if (d.length <= 2) return `(${d}`;
  const rest = d.slice(2);
  const cut = d.length === 11 ? 5 : 4;
  return rest.length <= cut
    ? `(${d.slice(0, 2)}) ${rest}`
    : `(${d.slice(0, 2)}) ${rest.slice(0, cut)}-${rest.slice(cut)}`;
}

/** Código curto: só letras e números, em maiúsculas. */
export function codeMask(v: string, max = 6) {
  return v
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, "")
    .slice(0, max);
}

/** Usuário de loja: minúsculas, números, ponto, - e _. */
export function usernameMask(v: string) {
  return v
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9._-]/g, "")
    .slice(0, 30);
}

/** Número inteiro positivo: só dígitos, sem zero à esquerda (até 7 dígitos). */
export function integerMask(v: string) {
  return digits(v, 7).replace(/^0+(?=\d)/, "");
}

export const MASKS = {
  cpf: cpfMask,
  phone: phoneMask,
  code: codeMask,
  username: usernameMask,
  integer: integerMask,
} as const;
export type MaskName = keyof typeof MASKS;
