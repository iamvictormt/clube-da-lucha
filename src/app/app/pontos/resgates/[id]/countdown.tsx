"use client";

import { useEffect, useState } from "react";

export function Countdown({ expiresAt }: { expiresAt: string }) {
  const [ms, setMs] = useState<number | null>(null);
  useEffect(() => {
    const tick = () => setMs(Math.max(0, new Date(expiresAt).getTime() - Date.now()));
    tick();
    const t = setInterval(tick, 30_000);
    return () => clearInterval(t);
  }, [expiresAt]);
  if (ms === null) return <p className="mt-2 h-5" />;
  if (ms === 0) return <p className="mt-2 text-sm font-bold text-wine">Código vencido. Recarregue a página.</p>;
  const h = Math.floor(ms / 3_600_000);
  const m = Math.floor((ms % 3_600_000) / 60_000);
  return (
    <p className="mt-2 text-sm font-bold text-muted">
      Vale por mais {h > 0 ? `${h}h ` : ""}
      {m}min
    </p>
  );
}
