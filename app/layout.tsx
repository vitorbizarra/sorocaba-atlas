import type { Metadata, Viewport } from "next";
import { IBM_Plex_Mono, IBM_Plex_Sans } from "next/font/google";
import { SITE } from "@/lib/dados";
import "./globals.css";

const sans = IBM_Plex_Sans({ subsets: ["latin"], variable: "--fonte", display: "swap" });
const mono = IBM_Plex_Mono({ subsets: ["latin"], weight: ["400", "600"], variable: "--fonte-num", display: "swap" });

export const metadata: Metadata = {
  metadataBase: new URL(SITE),
  title: "Atlas de Sorocaba: população, crimes e alagamento por bairro",
  description: "Compare os bairros de Sorocaba em um mapa interativo: população, idade, renda, crimes e áreas inundáveis, com dados do IBGE e da SSP-SP.",
  openGraph: {
    title: "Atlas de Sorocaba",
    description: "População, renda, crimes e áreas inundáveis em cada bairro de Sorocaba.",
    siteName: "Atlas de Sorocaba", locale: "pt_BR", type: "website", url: "/",
  },
  // título, descrição e imagem do X/Twitter vêm do openGraph de cada página
  twitter: { card: "summary_large_image" },
};
export const viewport: Viewport = { width: "device-width", initialScale: 1, themeColor: "#ffffff" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-BR" className={`${sans.variable} ${mono.variable}`}>
      <body>{children}</body>
    </html>
  );
}
