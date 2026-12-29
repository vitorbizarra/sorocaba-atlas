import { cache } from "react";
import { ImageResponse } from "next/og";
import { BASE, escala } from "./camadas";
import { atlas, contornos } from "./dados";

export const TAMANHO = { width: 1200, height: 630 };
const LADO = 550;

/** Contorno de cada bairro como caminho SVG, já na escala do banner. */
const caminhos = cache(async () => {
  const { features } = await contornos();
  const aneis = features.map((f) => ({ id: f.properties!.id as string, partes: (f.geometry.type === "Polygon" ? [f.geometry.coordinates] : f.geometry.coordinates).flat() }));
  const pontos = aneis.flatMap((a) => a.partes.flat());
  const xs = pontos.map((p) => p[0]), ys = pontos.map((p) => p[1]);
  const [x0, x1, y0, y1] = [xs, ys].flatMap((v) => [v.reduce((a, b) => Math.min(a, b)), v.reduce((a, b) => Math.max(a, b))]);
  // um grau de longitude é mais curto que um de latitude fora do equador
  const kx = Math.cos((((y0 + y1) / 2) * Math.PI) / 180);
  const k = LADO / Math.max((x1 - x0) * kx, y1 - y0);
  const mx = (LADO - (x1 - x0) * kx * k) / 2, my = (LADO - (y1 - y0) * k) / 2;
  const ponto = (p: number[]) => `${(mx + (p[0] - x0) * kx * k).toFixed(1)} ${(my + (y1 - p[1]) * k).toFixed(1)}`;
  return aneis.map((a) => ({ id: a.id, d: a.partes.map((r) => `M${r.map(ponto).join("L")}Z`).join("") }));
});

async function mapa(bairro?: string) {
  const dados = await atlas();
  const { cor } = escala(dados, "densidade");
  const formas = await caminhos();
  const corpo = formas.map(({ id, d }) => `<path d="${d}" fill="${bairro ? BASE : cor(dados.bairros[id].densidade) ?? BASE}" stroke="#fff" stroke-width="1"/>`).join("");
  const destaque = bairro ? `<path d="${formas.find((f) => f.id === bairro)!.d}" fill="#622551" stroke="#622551" stroke-width="3" stroke-linejoin="round"/>` : "";
  return `data:image/svg+xml;base64,${Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${LADO}" height="${LADO}" fill-rule="evenodd">${corpo}${destaque}</svg>`).toString("base64")}`;
}

/** Banner dos links compartilhados: texto e o mapa da cidade, com um bairro em destaque ou todos pela densidade. */
export async function previa({ titulo, linha, rodape, bairro }: { titulo: string; linha: string; rodape: string; bairro?: string }) {
  const corpo = Math.max(...titulo.split(" ").map((p) => p.length)) > 11 || titulo.length > 26 ? 60 : 76;
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", alignItems: "center", background: "#fff", color: "#10233f" }}>
        <div style={{ width: 570, display: "flex", flexDirection: "column", paddingLeft: 72 }}>
          <div style={{ display: "flex", fontSize: corpo, lineHeight: 1.1 }}>{titulo}</div>
          <div style={{ display: "flex", marginTop: 24, fontSize: 32, lineHeight: 1.35, color: "#4a5b72" }}>{linha}</div>
          <div style={{ display: "flex", marginTop: 40, paddingTop: 24, borderTop: "2px solid #cbd5e0", fontSize: 26, color: "#4a5b72" }}>{rodape}</div>
        </div>
        <img src={await mapa(bairro)} width={LADO} height={LADO} alt="" style={{ marginLeft: 40 }} />
      </div>
    ),
    TAMANHO,
  );
}
