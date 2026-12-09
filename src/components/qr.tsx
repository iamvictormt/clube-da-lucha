import QRCode from "qrcode";

/** QR em SVG gerado no servidor (o valor vem do nosso próprio banco). */
export async function Qr({ value, className = "" }: { value: string; className?: string }) {
  const svg = await QRCode.toString(value, {
    type: "svg",
    margin: 1,
    errorCorrectionLevel: "M",
    color: { dark: "#1f3d2b", light: "#fbf6ea" },
  });
  return <div className={className} role="img" aria-label={`QR code ${value}`} dangerouslySetInnerHTML={{ __html: svg }} />;
}
