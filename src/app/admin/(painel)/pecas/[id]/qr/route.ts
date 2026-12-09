import QRCode from "qrcode";
import { getAdmin } from "@/lib/admin";
import { db } from "@/lib/db";

// QR da peça para a gráfica. ?formato=png (padrão, 2000px) ou ?formato=svg (vetor).
export async function GET(request: Request, ctx: RouteContext<"/admin/pecas/[id]/qr">) {
  const admin = await getAdmin();
  if (!admin || admin.role !== "ADMIN") return new Response("Sem permissão", { status: 403 });
  const { id } = await ctx.params;
  const item = await db.item.findUnique({ where: { id }, include: { collection: true } });
  if (!item) return new Response("Peça não encontrada", { status: 404 });

  const url = `${process.env.APP_URL}/p/${item.code}`;
  const name = `qr-${item.collection.slug}-${item.name}`
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-");
  const format = new URL(request.url).searchParams.get("formato") === "svg" ? "svg" : "png";
  const inline = new URL(request.url).searchParams.has("ver");
  const disposition = `${inline ? "inline" : "attachment"}; filename="${name}-${item.code}.${format}"`;

  if (format === "svg") {
    const svg = await QRCode.toString(url, { type: "svg", margin: 2, errorCorrectionLevel: "Q" });
    return new Response(svg, { headers: { "Content-Type": "image/svg+xml", "Content-Disposition": disposition } });
  }
  const png = await QRCode.toBuffer(url, { type: "png", width: 2000, margin: 2, errorCorrectionLevel: "Q" });
  return new Response(new Uint8Array(png), { headers: { "Content-Type": "image/png", "Content-Disposition": disposition } });
}
