"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { registerByCode, type RegisterState } from "@/app/actions/collection";
import { ItemIcon } from "@/components/brand";

/** Registra a peça assim que a tela abre (o cliente só escaneou). */
export function RegisterResultView({ code }: { code: string }) {
  const [result, setResult] = useState<RegisterState>(undefined);
  const started = useRef(false);

  useEffect(() => {
    if (started.current) return;
    started.current = true;
    registerByCode(code).then(setResult, () => setResult({ status: "error" }));
  }, [code]);

  if (!result) {
    return (
      <div className="card mt-6 grid h-80 place-items-center p-6 text-center" aria-busy="true">
        <p className="text-lg font-bold">Registrando sua peça…</p>
      </div>
    );
  }

  if (result.status === "new") {
    return (
      <div className="card mt-6 p-6 text-center" role="status">
        <p className="eyebrow">{result.item.collection}</p>
        <div className="mt-4 flex justify-center">
          <ItemIcon src={result.item.image} name={result.item.name} size={140} />
        </div>
        <h1 className="mt-5 text-3xl font-black">Insígnia conquistada!</h1>
        <p className="mt-1 text-lg">{result.item.name}</p>
        {result.achievements.map((a) => (
          <p key={a} className="mt-4 rounded-2xl bg-mustard/30 p-3 font-bold">
            🏆 Você completou a conquista {a}! Peça sua recompensa na Coleção.
          </p>
        ))}
        <Actions />
      </div>
    );
  }

  const msg =
    result.status === "duplicate"
      ? { title: "Você já tem esta peça", body: `${result.item.name} já está na sua coleção. Cada peça conta uma vez.`, emoji: "" }
      : result.status === "invalid"
        ? { title: "QR não reconhecido", body: "Esse código não é de uma peça da coleção ativa. Confira se escaneou o QR da peça, e não o da embalagem.", emoji: "❓" }
        : result.status === "limit"
          ? { title: "Calma, luchador!", body: "Muitas tentativas seguidas. Espere um minuto e tente de novo.", emoji: "⏳" }
          : { title: "Algo deu errado", body: "Não conseguimos registrar agora. Tente de novo em instantes.", emoji: "⚠️" };

  return (
    <div className="card mt-6 p-6 text-center" role="alert">
      <div className="flex justify-center">
        {result.status === "duplicate" ? (
          <ItemIcon src={result.item.image} name={result.item.name} size={112} />
        ) : (
          <span className="grid size-24 place-items-center rounded-full bg-cream text-5xl" aria-hidden="true">
            {msg.emoji}
          </span>
        )}
      </div>
      <h1 className="mt-5 text-2xl font-black">{msg.title}</h1>
      <p className="mt-2 text-muted">{msg.body}</p>
      <Actions />
    </div>
  );
}

function Actions() {
  return (
    <div className="mt-6 grid grid-cols-2 gap-3">
      <Link href="/app/registrar" className="btn btn-outline">
        Registrar outra
      </Link>
      <Link href="/app/colecao" className="btn btn-wine">
        Ver coleção
      </Link>
    </div>
  );
}
