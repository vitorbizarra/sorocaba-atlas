import type { Metadata, Viewport } from "next";
import { Archivo } from "next/font/google";
import "maplibre-gl/dist/maplibre-gl.css";
import "./globals.css";

const archivo = Archivo({ subsets: ["latin"], axes: ["wdth"], variable: "--fonte", display: "swap" });

export const metadata: Metadata = {
  title: "Atlas de Sorocaba: população, crimes e alagamento por bairro",
  description: "Mapa interativo dos bairros de Sorocaba com população, idade, renda, crimes, áreas inundáveis e estrutura urbana, feito com dados públicos.",
  openGraph: { title: "Atlas de Sorocaba", description: "População, crimes, alagamento e renda em cada bairro de Sorocaba.", locale: "pt_BR", type: "website" },
};
export const viewport: Viewport = { width: "device-width", initialScale: 1, themeColor: "#ffffff" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-BR" className={archivo.variable}>
      <head>
        <link rel="preload" href="/data/atlas.json" as="fetch" crossOrigin="anonymous" />
      </head>
      <body>{children}</body>
    </html>
  );
}
