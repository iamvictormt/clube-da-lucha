import type { ClaimStatus } from "@/generated/prisma/enums";

const MAP: Record<ClaimStatus | "LOCKED", { label: string; cls: string }> = {
  LOCKED: { label: "Bloqueada", cls: "bg-line text-muted" },
  AVAILABLE: { label: "Disponível", cls: "bg-mustard text-forest" },
  REQUESTED: { label: "Solicitada", cls: "bg-mustard/40 text-forest" },
  APPROVED: { label: "Aprovada", cls: "bg-leaf/20 text-leaf" },
  DELIVERED: { label: "Entregue", cls: "bg-leaf text-white" },
  CANCELED: { label: "Cancelada", cls: "bg-wine/15 text-wine" },
};

export function ClaimStatusTag({ status }: { status: ClaimStatus | "LOCKED" }) {
  const s = MAP[status];
  return <span className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-bold ${s.cls}`}>{s.label}</span>;
}
