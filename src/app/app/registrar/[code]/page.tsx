import type { Metadata } from "next";
import { Suspense } from "react";
import { requireCustomer } from "@/lib/dal";
import { RegisterResultView } from "./result";

export const metadata: Metadata = { title: "Registrando peça" };

export default function RegisterCodePage({ params }: PageProps<"/app/registrar/[code]">) {
  return (
    <Suspense fallback={<div className="card mt-6 h-80 animate-pulse" />}>
      <Code params={params} />
    </Suspense>
  );
}

async function Code({ params }: { params: PageProps<"/app/registrar/[code]">["params"] }) {
  const { code } = await params;
  await requireCustomer(`/app/registrar/${code}`);
  return <RegisterResultView code={code} />;
}
