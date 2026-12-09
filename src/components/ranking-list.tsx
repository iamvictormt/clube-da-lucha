import Link from "next/link";
import { Avatar } from "./brand";
import { uploadUrl } from "@/lib/uploads";
import type { RankingRow } from "@/lib/collection";

function Trophy({ place }: { place: number }) {
  const color = place === 1 ? "#e6b53d" : place === 2 ? "#b9b2a3" : place === 3 ? "#c58b52" : "#e6b53d";
  return (
    <svg viewBox="0 0 24 24" className="size-5" fill={color} aria-hidden="true">
      <path d="M7 3h10v5a5 5 0 0 1-10 0zM5 4H3v1a4 4 0 0 0 4 4V7.5A2 2 0 0 1 5 5.5zM19 4h2v1a4 4 0 0 1-4 4V7.5a2 2 0 0 0 2-2zM11 14h2v3h3v3H8v-3h3z" />
    </svg>
  );
}

export function RankingList({ rows, meId, compact = false }: { rows: RankingRow[]; meId?: string; compact?: boolean }) {
  if (rows.length === 0) {
    return <p className="py-4 text-muted">Ninguém pontuou ainda. Registre uma peça e saia na frente!</p>;
  }
  return (
    <ol className="divide-y divide-line">
      {rows.map((r) => (
        <li key={r.customerId}>
          <Link
            href={`/app/membro/${r.customerId}`}
            className={`flex items-center gap-3 py-3 ${r.customerId === meId ? "-mx-2 rounded-xl bg-mustard/20 px-2" : ""}`}
          >
            <span className="w-7 text-lg font-bold">{r.position}.</span>
            {!compact && <Avatar src={uploadUrl(r.photoPath)} size={36} ring={false} />}
            <span className="flex-1 truncate text-lg font-medium">
              {r.nickname}
              {r.customerId === meId && <span className="ml-1 text-sm text-muted">(você)</span>}
            </span>
            <span className="text-lg font-bold">{r.badges}</span>
            <Trophy place={r.position} />
          </Link>
        </li>
      ))}
    </ol>
  );
}
