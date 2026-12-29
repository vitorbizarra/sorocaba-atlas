import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { cache } from "react";
import { formata } from "./camadas";
import type { AtlasData, Lugar, Risco } from "./types";

/** Endereço público do site. A Vercel preenche a variável; fora dela, vale o servidor local. */
export const SITE = process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : "http://localhost:3000";

const le = async (nome: string) => JSON.parse(await readFile(join(process.cwd(), "public", "data", nome), "utf8"));

/** Lê os dados no servidor, durante o build. */
export const atlas = cache((): Promise<AtlasData> => le("atlas.json"));
export const riscos = cache(async (): Promise<Risco[]> => ((await le("risco.geojson")) as GeoJSON.FeatureCollection).features.map((f) => f.properties as Risco));

export const contornos = cache((): Promise<GeoJSON.FeatureCollection<GeoJSON.Polygon | GeoJSON.MultiPolygon>> => le("bairros.geojson"));

/** Frase de abertura da página do bairro, também usada como descrição nos buscadores. */
export function resumo(b: Lugar): string {
  const partes = [`${formata(b.populacao, "inteiro")} moradores no Censo 2022`];
  if (b.idade_mediana !== null) partes.push(`idade mediana de ${formata(b.idade_mediana, "inteiro")} anos`);
  if (b.renda !== null) partes.push(`renda média de ${formata(b.renda, "reais")} por responsável pelo domicílio`);
  return `${b.nome} tem ${partes.length > 1 ? `${partes.slice(0, -1).join(", ")} e ${partes[partes.length - 1]}` : partes[0]}.`;
}
