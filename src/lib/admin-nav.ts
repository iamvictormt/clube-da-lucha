// Itens do menu da equipe (sem "server-only": o menu roda no navegador).
import type { AdminRole } from "@/generated/prisma/enums";

export type NavIcon = "home" | "cash" | "store" | "gift" | "users" | "box" | "trophy" | "calendar" | "team" | "log" | "coins" | "help";
export const NAV_GROUPS = ["Dia a dia", "Catálogo", "Gestão"] as const;
export const NAV: { href: string; label: string; icon: NavIcon; group: (typeof NAV_GROUPS)[number]; roles: AdminRole[] }[] = [
  { href: "/admin", label: "Resumo", icon: "home", group: "Dia a dia", roles: ["ADMIN", "MODERATOR"] },
  { href: "/admin/resgates", label: "Recompensas", icon: "gift", group: "Dia a dia", roles: ["MODERATOR"] },
  { href: "/admin/membros", label: "Membros", icon: "users", group: "Dia a dia", roles: ["MODERATOR"] },
  { href: "/admin/pecas", label: "Coleções e peças", icon: "box", group: "Catálogo", roles: [] },
  { href: "/admin/conquistas", label: "Conquistas", icon: "trophy", group: "Catálogo", roles: [] },
  { href: "/admin/premios", label: "Prêmios de pontos", icon: "cash", group: "Catálogo", roles: [] },
  { href: "/admin/pontos", label: "Pontos por compra", icon: "coins", group: "Catálogo", roles: [] },
  { href: "/admin/campanhas", label: "Campanhas", icon: "calendar", group: "Catálogo", roles: [] },
  { href: "/admin/lojas", label: "Lojas", icon: "store", group: "Gestão", roles: [] },
  { href: "/admin/equipe", label: "Equipe do painel", icon: "team", group: "Gestão", roles: [] },
  { href: "/admin/registro", label: "Registro de ações", icon: "log", group: "Gestão", roles: [] },
  { href: "/admin/ajuda", label: "Ajuda", icon: "help", group: "Gestão", roles: ["MODERATOR"] },
];
