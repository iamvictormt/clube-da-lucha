"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import jsQR from "jsqr";

/** Tira o código da peça do conteúdo do QR (…/p/CODIGO) ou aceita o código digitado. */
function extractCode(text: string) {
  const m = /\/p\/([A-Za-z0-9]{4,16})/.exec(text);
  if (m) return m[1].toUpperCase();
  const plain = text.trim().replace(/[^A-Za-z0-9]/g, "");
  return /^[A-Za-z0-9]{4,16}$/.test(plain) && !text.includes("://") ? plain.toUpperCase() : null;
}

export function Scanner() {
  const router = useRouter();
  const video = useRef<HTMLVideoElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const [state, setState] = useState<"idle" | "starting" | "scanning" | "denied" | "unsupported">("idle");
  const [hint, setHint] = useState<string | null>(null);
  const [manual, setManual] = useState("");
  const stream = useRef<MediaStream | null>(null);
  const raf = useRef<number>(0);

  function stop() {
    cancelAnimationFrame(raf.current);
    stream.current?.getTracks().forEach((t) => t.stop());
    stream.current = null;
  }
  useEffect(() => stop, []);

  async function start() {
    if (!navigator.mediaDevices?.getUserMedia) return setState("unsupported");
    setState("starting");
    try {
      stream.current = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "environment" }, audio: false });
      const v = video.current!;
      v.srcObject = stream.current;
      await v.play();
      setState("scanning");
      tick();
    } catch {
      setState("denied");
    }
  }

  function tick() {
    const v = video.current;
    const c = canvas.current;
    if (!v || !c || !stream.current) return;
    if (v.readyState === v.HAVE_ENOUGH_DATA) {
      c.width = v.videoWidth;
      c.height = v.videoHeight;
      const ctx = c.getContext("2d", { willReadFrequently: true })!;
      ctx.drawImage(v, 0, 0, c.width, c.height);
      const found = jsQR(ctx.getImageData(0, 0, c.width, c.height).data, c.width, c.height);
      if (found?.data) {
        const code = extractCode(found.data);
        if (code) {
          stop();
          router.push(`/app/registrar/${code}`);
          return;
        }
        setHint("Esse é o QR da embalagem. Procure o QR que vem na peça.");
      }
    }
    raf.current = requestAnimationFrame(tick);
  }

  function submitManual(e: React.FormEvent) {
    e.preventDefault();
    const code = extractCode(manual);
    if (!code) return setHint("Código inválido. Confira as letras e números impressos abaixo do QR.");
    stop();
    router.push(`/app/registrar/${code}`);
  }

  return (
    <div className="mt-5 space-y-5">
      <div className="card overflow-hidden p-0">
        <div className="relative aspect-square bg-forest">
          <video ref={video} className={`size-full object-cover ${state === "scanning" ? "" : "hidden"}`} playsInline muted />
          <canvas ref={canvas} className="hidden" />
          {state === "scanning" && <div className="pointer-events-none absolute inset-[18%] rounded-3xl border-4 border-mustard/90" aria-hidden="true" />}
          {state !== "scanning" && (
            <div className="absolute inset-0 grid place-items-center p-6 text-center text-white">
              <div>
                {state === "denied" && <p className="mb-4">Sem acesso à câmera. Libere a câmera nas configurações ou digite o código abaixo.</p>}
                {state === "unsupported" && <p className="mb-4">Este navegador não abre a câmera. Use a câmera do celular ou digite o código.</p>}
                {(state === "idle" || state === "denied") && (
                  <button type="button" onClick={start} className="btn bg-mustard text-forest">
                    Abrir câmera
                  </button>
                )}
                {state === "starting" && <p>Abrindo a câmera…</p>}
              </div>
            </div>
          )}
        </div>
        {hint && (
          <p role="status" className="bg-mustard/20 px-4 py-3 text-sm font-bold">
            {hint}
          </p>
        )}
      </div>

      <form onSubmit={submitManual} className="card space-y-3 p-5">
        <label htmlFor="code" className="block font-bold">
          Ou digite o código da peça
        </label>
        <input
          id="code"
          value={manual}
          onChange={(e) => setManual(e.target.value)}
          className="field font-mono uppercase tracking-widest"
          placeholder="EX.: 7KX2MPQ9"
          autoCapitalize="characters"
          autoComplete="off"
        />
        <button type="submit" className="btn btn-wine w-full">
          Registrar
        </button>
      </form>
    </div>
  );
}
