import "server-only";
import { db } from "./db";

/**
 * O que aparece no Registro de ações: só o que importa para segurança e dinheiro.
 * Ação que não está aqui não é mostrada (logins antigos, edições simples etc.).
 */
export const LOG_CATEGORIES = {
  acessos: { label: "Acessos", tone: "bg-forest text-cream", icon: "key" },
  pontos: { label: "Pontos", tone: "bg-mustard text-forest", icon: "coin" },
  recompensas: { label: "Recompensas", tone: "bg-leaf text-cream", icon: "gift" },
  moderacao: { label: "Moderação", tone: "bg-wine text-cream", icon: "flag" },
  catalogo: { label: "Catálogo", tone: "bg-line text-forest", icon: "box" },
  dados: { label: "Dados", tone: "bg-wine-dark text-cream", icon: "download" },
} as const;
export type LogCategory = keyof typeof LOG_CATEGORIES;

type D = Record<string, unknown>;
type Phrase = { category: LogCategory; text: (target: string, d: D) => string };

const PHRASES: Record<string, Phrase> = {
  // Acessos
  "adicionou à equipe": { category: "acessos", text: (t) => `deu acesso ao painel para ${t}` },
  "desativou membro da equipe": { category: "acessos", text: (t) => `tirou o acesso ao painel de ${t}` },
  "reativou membro da equipe": { category: "acessos", text: (t) => `devolveu o acesso ao painel de ${t}` },
  "criou loja": { category: "acessos", text: (t) => `criou a loja ${t}` },
  "desativou loja": { category: "acessos", text: (t) => `desativou a loja ${t}` },
  "reativou loja": { category: "acessos", text: (t) => `reativou a loja ${t}` },
  "cadastrou gerente de loja": { category: "acessos", text: (t) => `cadastrou ${t} como gerente` },
  "cadastrou vendedor": { category: "acessos", text: (t) => `cadastrou o vendedor ${t}` },
  "desativou acesso da loja": { category: "acessos", text: (t) => `tirou o acesso de ${t}` },
  "desativou vendedor": { category: "acessos", text: (t) => `tirou o acesso de ${t}` },
  "reativou acesso da loja": { category: "acessos", text: (t) => `devolveu o acesso de ${t}` },
  "reativou vendedor": { category: "acessos", text: (t) => `devolveu o acesso de ${t}` },
  "trocou senha de acesso da loja": { category: "acessos", text: (t) => `trocou a senha de ${t}` },
  "trocou senha de vendedor": { category: "acessos", text: (t) => `trocou a senha de ${t}` },
  // Pontos
  "desfez lançamento": { category: "pontos", text: (t, d) => `desfez um lançamento de ${d.points ?? "?"} pontos de ${t}` },
  // Recompensas
  "aprovou e entregou recompensa": { category: "recompensas", text: (t) => `aprovou a recompensa de ${t}` },
  "cancelou recompensa": { category: "recompensas", text: (t, d) => `cancelou a recompensa de ${t}${d.reason ? ` (“${d.reason}”)` : ""}` },
  // Moderação
  "removeu foto de membro": { category: "moderacao", text: (t) => `removeu a foto de ${t}` },
  "tirou membro do ranking": { category: "moderacao", text: (t) => `tirou ${t} do ranking` },
  "voltou membro ao ranking": { category: "moderacao", text: (t) => `voltou ${t} ao ranking` },
  "trocou apelido inadequado": { category: "moderacao", text: (t) => `trocou o apelido inadequado de um membro (agora ${t})` },
  // Catálogo
  "criou peça": { category: "catalogo", text: (t) => `criou a peça ${t} e gerou o QR` },
  "criou coleção": { category: "catalogo", text: (t) => `criou a coleção ${t}` },
  "criou conquista": { category: "catalogo", text: (t) => `criou a conquista ${t}` },
  "criou campanha": { category: "catalogo", text: (t) => `criou a campanha ${t}` },
  "criou temporada": { category: "catalogo", text: (t) => `criou a campanha ${t}` }, // nome antigo
  // Dados
  "exportou relatório de participação": { category: "dados", text: () => "baixou o relatório de participação (dados dos membros)" },
};

export const IMPORTANT_ACTIONS = Object.keys(PHRASES);
export const actionsOf = (c: LogCategory) => IMPORTANT_ACTIONS.filter((a) => PHRASES[a].category === c);

type Log = { action: string; targetType: string; targetId: string; details: string };

/** Busca de uma vez os nomes de tudo que aparece na lista. */
export async function describeLogs(logs: Log[]) {
  const ids = (type: string) => [...new Set(logs.filter((l) => l.targetType === type).map((l) => l.targetId))];
  const [customers, storeUsers, stores, admins, claims, items, collections, achievements, seasons] = await Promise.all([
    db.customer.findMany({ where: { id: { in: ids("customer") } }, select: { id: true, nickname: true } }),
    db.storeUser.findMany({ where: { id: { in: ids("storeUser") } }, select: { id: true, name: true, store: { select: { name: true } } } }),
    db.store.findMany({ where: { id: { in: ids("store") } }, select: { id: true, name: true } }),
    db.adminUser.findMany({ where: { id: { in: ids("admin") } }, select: { id: true, name: true } }),
    db.rewardClaim.findMany({ where: { id: { in: ids("claim") } }, select: { id: true, customer: { select: { nickname: true } }, achievement: { select: { name: true } } } }),
    db.item.findMany({ where: { id: { in: ids("item") } }, select: { id: true, name: true } }),
    db.collection.findMany({ where: { id: { in: ids("collection") } }, select: { id: true, name: true } }),
    db.achievement.findMany({ where: { id: { in: ids("achievement") } }, select: { id: true, name: true } }),
    db.season.findMany({ where: { id: { in: ids("season") } }, select: { id: true, name: true } }),
  ]);
  const names = new Map<string, string>([
    ...customers.map((c) => [`customer:${c.id}`, c.nickname] as const),
    ...storeUsers.map((u) => [`storeUser:${u.id}`, `${u.name} (${u.store.name})`] as const),
    ...stores.map((s) => [`store:${s.id}`, s.name] as const),
    ...admins.map((a) => [`admin:${a.id}`, a.name] as const),
    ...claims.map((c) => [`claim:${c.id}`, `${c.customer.nickname} (${c.achievement.name})`] as const),
    ...items.map((i) => [`item:${i.id}`, i.name] as const),
    ...collections.map((c) => [`collection:${c.id}`, c.name] as const),
    ...achievements.map((a) => [`achievement:${a.id}`, a.name] as const),
    ...seasons.map((s) => [`season:${s.id}`, s.name] as const),
  ]);

  return (l: Log) => {
    const p = PHRASES[l.action];
    if (!p) return null;
    let d: D = {};
    try {
      d = l.details ? JSON.parse(l.details) : {};
    } catch {}
    const fallback = typeof d.name === "string" ? d.name : typeof d.username === "string" ? d.username : typeof d.email === "string" ? d.email : "um registro apagado";
    const target = names.get(`${l.targetType}:${l.targetId}`) ?? fallback;
    return { category: p.category, text: p.text(target, d) };
  };
}
