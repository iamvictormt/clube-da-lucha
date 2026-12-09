export function onlyDigits(v: string) {
  return v.replace(/\D/g, "");
}

export function isValidCpf(raw: string) {
  const cpf = onlyDigits(raw);
  if (cpf.length !== 11 || /^(\d)\1{10}$/.test(cpf)) return false;
  const calc = (len: number) => {
    let sum = 0;
    for (let i = 0; i < len; i++) sum += Number(cpf[i]) * (len + 1 - i);
    const rest = (sum * 10) % 11;
    return rest === 10 ? 0 : rest;
  };
  return calc(9) === Number(cpf[9]) && calc(10) === Number(cpf[10]);
}

export function formatCpf(cpf: string) {
  const d = onlyDigits(cpf);
  return d.replace(/(\d{3})(\d{3})(\d{3})(\d{2})/, "$1.$2.$3-$4");
}

export function maskCpf(cpf: string) {
  const d = onlyDigits(cpf);
  return `***.${d.slice(3, 6)}.${d.slice(6, 9)}-**`;
}

const pts = new Intl.NumberFormat("pt-BR");
export function formatPoints(n: number) {
  return pts.format(n);
}

const brl = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" });
export function formatMoney(cents: number) {
  return brl.format(cents / 100);
}

const dt = new Intl.DateTimeFormat("pt-BR", {
  day: "2-digit",
  month: "short",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
  timeZone: "America/Sao_Paulo",
});
export function formatDateTime(d: Date) {
  return dt.format(d);
}

const ALPHABET = "23456789ABCDEFGHJKLMNPQRSTUVWXYZ"; // sem 0/O/1/I para não confundir no caixa
export function randomCode(len: number) {
  const bytes = crypto.getRandomValues(new Uint8Array(len));
  return Array.from(bytes, (b) => ALPHABET[b % ALPHABET.length]).join("");
}

export function nicknameKey(nick: string) {
  return nick.trim().toLocaleLowerCase("pt-BR");
}

export function ageOn(birth: Date, today = new Date()) {
  let age = today.getFullYear() - birth.getFullYear();
  const m = today.getMonth() - birth.getMonth();
  if (m < 0 || (m === 0 && today.getDate() < birth.getDate())) age--;
  return age;
}

const d = new Intl.DateTimeFormat("pt-BR", { day: "2-digit", month: "short", year: "numeric", timeZone: "America/Sao_Paulo" });
export function formatDate(v: Date) {
  return d.format(v);
}

export function hoursAgo(h: number) {
  return new Date(Date.now() - h * 3_600_000);
}
