import type { RedemptionStatus } from "@/generated/prisma/enums";
import { formatDateTime, formatMoney, formatPoints } from "@/lib/format";

const R: Record<RedemptionStatus, { label: string; cls: string }> = {
  PENDING: { label: "Pronto para usar", cls: "bg-mustard text-forest" },
  USED: { label: "Usado", cls: "bg-leaf text-white" },
  CANCELED: { label: "Cancelado", cls: "bg-line text-muted" },
  EXPIRED: { label: "Vencido", cls: "bg-line text-muted" },
};

export function RedemptionTag({ status }: { status: RedemptionStatus }) {
  return <span className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-bold ${R[status].cls}`}>{R[status].label}</span>;
}

type Tx = { id: string; points: number; amountCents: number | null; description: string; createdAt: Date; store: { name: string } | null };

export function TxList({ items }: { items: Tx[] }) {
  if (items.length === 0) return <p className="py-6 text-center text-muted">Nenhuma movimentação ainda.</p>;
  return (
    <ul className="divide-y divide-line">
      {items.map((t) => (
        <li key={t.id} className="flex items-center justify-between gap-4 py-3">
          <div className="min-w-0">
            <p className="truncate font-bold">{t.description}</p>
            <p className="text-sm text-muted">
              {formatDateTime(t.createdAt)}
              {t.store && ` · ${t.store.name}`}
              {t.amountCents != null && ` · ${formatMoney(t.amountCents)}`}
            </p>
          </div>
          <span className={`shrink-0 text-xl font-black ${t.points >= 0 ? "text-leaf" : "text-wine"}`}>
            {t.points >= 0 ? "+" : "−"}
            {formatPoints(Math.abs(t.points))}
          </span>
        </li>
      ))}
    </ul>
  );
}
