import type { Metadata, Viewport } from "next";
import { Roboto } from "next/font/google";
import "./globals.css";

const roboto = Roboto({ subsets: ["latin"], weight: ["400", "500", "700", "900"], variable: "--font-roboto" });

export const metadata: Metadata = {
  title: { default: "Clube da Lucha — Nachoman", template: "%s · Clube da Lucha" },
  description: "Colecione os luchadores da Nachoman, ganhe insígnias, suba no ranking e junte pontos a cada compra.",
};

export const viewport: Viewport = { themeColor: "#9e3b3b" };

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="pt-BR" className={roboto.variable}>
      <body className="min-h-dvh">{children}</body>
    </html>
  );
}
