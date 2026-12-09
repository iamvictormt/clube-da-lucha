import type { Metadata } from "next";
import { Scanner } from "./scanner";

export const metadata: Metadata = { title: "Registrar uma peça" };

export default function RegisterPage() {
  return (
    <>
      <h1 className="text-3xl font-black tracking-tight">Registrar uma peça</h1>
      <p className="mt-1 text-muted">Aponte a câmera para o QR que vem na peça (paper toy, máscara, adesivo ou ringue).</p>
      <Scanner />
    </>
  );
}
