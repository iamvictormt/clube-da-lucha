import { Suspense } from "react";
import { PageHeader } from "@/components/admin-ui";
import { getPointsPerReal } from "@/lib/club-settings";
import { requireStoreUser, SELLER_UNDO_MINUTES } from "@/lib/store";
import { Counter } from "./counter";

export default function SellPage() {
  return (
    <>
      <PageHeader
        eyebrow="Balcão"
        title="Lançar pontos"
        description="Peça só o CPF. Se a pessoa ainda não tem conta, você cria na hora com o nome."
      />
      <Suspense fallback={<div className="card h-72 animate-pulse" />}>
        <Guard />
      </Suspense>
    </>
  );
}

async function Guard() {
  await requireStoreUser();
  const pointsPerReal = await getPointsPerReal();
  return (
    <>
      <p className="-mt-3 mb-5 text-sm font-bold text-muted">
        R$ 1 = {pointsPerReal} {pointsPerReal === 1 ? "ponto" : "pontos"}
      </p>
    <Counter
      pointsPerReal={pointsPerReal}
      undoMinutes={SELLER_UNDO_MINUTES}
    />
    </>
  );
}
