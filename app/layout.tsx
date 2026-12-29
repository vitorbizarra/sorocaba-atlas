import type { Metadata, Viewport } from "next";
import { IBM_Plex_Mono, IBM_Plex_Sans } from "next/font/google";
import { SITE } from "@/lib/dados";
import "./globals.css";

const sans = IBM_Plex_Sans({ subsets: ["latin"], axes: ["wdth"], variable: "--fonte", display: "swap" });
const mono = IBM_Plex_Mono({ subsets: ["latin"], weight: ["400", "600"], variable: "--fonte-num", display: "swap" });

export const metadata: Metadata = {
  metadataBase: new URL(SITE),
  title: "Atlas de Sorocaba: população, crimes e alagamento por bairro",
  description: "Mapa interativo dos bairros de Sorocaba com população, idade, renda, crimes, áreas inundáveis e estrutura urbana, feito com dados públicos.",
  openGraph: { title: "Atlas de Sorocaba", description: "População, crimes, alagamento e renda em cada bairro de Sorocaba.", locale: "pt_BR", type: "website" },
};
export const viewport: Viewport = { width: "device-width", initialScale: 1, themeColor: "#ffffff" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-BR" className={`${sans.variable} ${mono.variable}`}>
      <body>{children}</body>
    </html>
  );
}
