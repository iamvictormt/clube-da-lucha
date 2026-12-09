import { Suspense } from "react";
import { PageHeader } from "@/components/admin-ui";
import { POINTS_PER_REAL } from "@/lib/rules";
import { requireStoreUser, SELLER_UNDO_MINUTES } from "@/lib/store";
import { Counter } from "./counter";

export default function SellPage() {
  return (
    <>
      <PageHeader
        eyebrow="Balcão"
        title="Lançar pontos"
        description={`Peça só o CPF. Se a pessoa ainda não tem conta, você cria na hora com o nome. R$ 1 = ${POINTS_PER_REAL} ponto.`}
      />
      <Suspense fallback={<div className="card h-72 animate-pulse" />}>
        <Guard />
      </Suspense>
    </>
  );
}

async function Guard() {
  await requireStoreUser();
  return (
    <Counter
      pointsPerReal={POINTS_PER_REAL}
      undoMinutes={SELLER_UNDO_MINUTES}
    />
  );
}
