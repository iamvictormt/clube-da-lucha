import "server-only";
import { createHash } from "node:crypto";
import { mkdir, readFile, unlink, writeFile } from "node:fs/promises";
import path from "node:path";

/**
 * Imagens enviadas vão para o Cloudinary, uma pasta por tipo de upload:
 *   {CLOUDINARY_FOLDER}/perfis     foto de perfil dos membros
 *   {CLOUDINARY_FOLDER}/insignias  imagem da insígnia de cada peça
 *   {CLOUDINARY_FOLDER}/colecoes   ícone de cada coleção
 *   {CLOUDINARY_FOLDER}/conquistas ícone de cada conquista
 *   {CLOUDINARY_FOLDER}/premios    foto de cada prêmio da loja de pontos
 * Sem as chaves do Cloudinary no .env (desenvolvimento), grava em storage/uploads/<pasta>.
 *
 * No banco fica só o identificador: o public_id do Cloudinary ("clube-da-lucha/perfis/<uuid>")
 * ou o caminho local ("perfis/<uuid>.jpg", com extensão).
 */
export const UPLOAD_FOLDERS = { profile: "perfis", badge: "insignias", collection: "colecoes", achievement: "conquistas", reward: "premios" } as const;
export type UploadKind = keyof typeof UPLOAD_FOLDERS;

export const UPLOAD_DIR = path.join(process.cwd(), "storage", "uploads");
const MAX_BYTES = 2 * 1024 * 1024;
const LOCAL_RE = /^(perfis|insignias|colecoes|conquistas|premios)\/[\w-]+\.(jpg|png|webp)$/;

const SIGNATURES: { ext: string; mime: string; test: (b: Uint8Array) => boolean }[] = [
  { ext: "jpg", mime: "image/jpeg", test: (b) => b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff },
  { ext: "png", mime: "image/png", test: (b) => b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47 },
  { ext: "webp", mime: "image/webp", test: (b) => b[0] === 0x52 && b[1] === 0x49 && b[2] === 0x46 && b[3] === 0x46 && b[8] === 0x57 && b[9] === 0x45 },
];

function cloudinary() {
  const cloud = process.env.CLOUDINARY_CLOUD_NAME;
  const key = process.env.CLOUDINARY_API_KEY;
  const secret = process.env.CLOUDINARY_API_SECRET;
  if (!cloud || !key || !secret) return null;
  return { cloud, key, secret, root: (process.env.CLOUDINARY_FOLDER || "clube-da-lucha").replace(/^\/+|\/+$/g, "") };
}

/** Assinatura das chamadas autenticadas do Cloudinary: sha1 dos parâmetros em ordem alfabética + segredo. */
function sign(params: Record<string, string>, secret: string) {
  const base = Object.keys(params)
    .sort()
    .map((k) => `${k}=${params[k]}`)
    .join("&");
  return createHash("sha1").update(base + secret).digest("hex");
}

export type UploadResult = { ok: true; name: string } | { ok: false; error: string };

/** Valida pelo conteúdo do arquivo (não pela extensão) e envia para a pasta do tipo. */
export async function saveImage(file: File | null, kind: UploadKind): Promise<UploadResult | null> {
  if (!file || file.size === 0) return null;
  if (file.size > MAX_BYTES) return { ok: false, error: "A imagem precisa ter até 2 MB." };
  const bytes = new Uint8Array(await file.arrayBuffer());
  const type = SIGNATURES.find((s) => s.test(bytes));
  if (!type) return { ok: false, error: "Envie uma imagem JPG, PNG ou WEBP." };
  const id = crypto.randomUUID();
  const folder = UPLOAD_FOLDERS[kind];

  const cld = cloudinary();
  if (!cld) {
    await mkdir(path.join(UPLOAD_DIR, folder), { recursive: true });
    const name = `${folder}/${id}.${type.ext}`;
    await writeFile(path.join(UPLOAD_DIR, name), bytes);
    return { ok: true, name };
  }

  const params = { folder: `${cld.root}/${folder}`, public_id: id, timestamp: String(Math.floor(Date.now() / 1000)) };
  const body = new FormData();
  body.set("file", new Blob([bytes], { type: type.mime }));
  for (const [k, v] of Object.entries(params)) body.set(k, v);
  body.set("api_key", cld.key);
  body.set("signature", sign(params, cld.secret));
  try {
    const res = await fetch(`https://api.cloudinary.com/v1_1/${cld.cloud}/image/upload`, { method: "POST", body });
    const json = (await res.json()) as { public_id?: string; error?: { message: string } };
    if (!res.ok || !json.public_id) {
      console.error("[cloudinary] upload falhou:", json.error?.message ?? res.status);
      return { ok: false, error: "Não conseguimos enviar a imagem agora. Tente de novo." };
    }
    return { ok: true, name: json.public_id };
  } catch (e) {
    console.error("[cloudinary] upload falhou:", e);
    return { ok: false, error: "Não conseguimos enviar a imagem agora. Tente de novo." };
  }
}

export async function removeUpload(name: string | null | undefined) {
  if (!name) return;
  if (LOCAL_RE.test(name)) {
    await unlink(path.join(UPLOAD_DIR, name)).catch(() => {});
    return;
  }
  const cld = cloudinary();
  if (!cld) return;
  const params = { invalidate: "true", public_id: name, timestamp: String(Math.floor(Date.now() / 1000)) };
  const body = new URLSearchParams({ ...params, api_key: cld.key, signature: sign(params, cld.secret) });
  await fetch(`https://api.cloudinary.com/v1_1/${cld.cloud}/image/destroy`, { method: "POST", body }).catch((e) =>
    console.error("[cloudinary] exclusão falhou:", e),
  );
}

/** URL para exibir, em 256px e no melhor formato para o aparelho. Foto de perfil é recortada no rosto; ícone de peça não é recortado. */
export function uploadUrl(name: string | null | undefined) {
  if (!name) return null;
  if (LOCAL_RE.test(name)) return `/arquivos/${name}`;
  const cloud = process.env.CLOUDINARY_CLOUD_NAME;
  if (!cloud) return null;
  const isIcon = [UPLOAD_FOLDERS.badge, UPLOAD_FOLDERS.collection, UPLOAD_FOLDERS.achievement].some((f) => name.includes(`/${f}/`));
  // Ícones aparecem inteiros; foto de prêmio é recortada para encher o quadrado; perfil, no rosto.
  const isReward = name.includes(`/${UPLOAD_FOLDERS.reward}/`);
  const t = isIcon ? "c_fit,w_256,h_256" : isReward ? "c_fill,g_auto,w_256,h_256" : "c_fill,g_face,w_256,h_256";
  return `https://res.cloudinary.com/${cloud}/image/upload/${t},f_auto,q_auto/${name}`;
}

export async function readLocalUpload(name: string) {
  const m = LOCAL_RE.exec(name);
  if (!m) return null;
  const data = await readFile(path.join(UPLOAD_DIR, name)).catch(() => null);
  return data && { data, type: SIGNATURES.find((s) => s.ext === m[2])!.mime };
}
