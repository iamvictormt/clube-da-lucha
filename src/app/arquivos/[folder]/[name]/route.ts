import { readLocalUpload } from "@/lib/uploads";

// Só usado em desenvolvimento, quando o Cloudinary não está configurado.
export async function GET(_: Request, ctx: RouteContext<"/arquivos/[folder]/[name]">) {
  const { folder, name } = await ctx.params;
  const file = await readLocalUpload(`${folder}/${name}`);
  if (!file) return new Response("Não encontrado", { status: 404 });
  return new Response(file.data, {
    headers: { "Content-Type": file.type, "Cache-Control": "public, max-age=31536000, immutable", "X-Content-Type-Options": "nosniff" },
  });
}
