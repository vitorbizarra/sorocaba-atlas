import type { AtlasData } from "./types";
import { posicao } from "./camadas";

export type Destaque = { k: string; alto: boolean; lugar: number; total: number };

const CANDIDATOS = ["renda", "idosos", "criancas", "densidade", "crimes", "c_roubo", "c_veiculo", "c_agressao", "inund_dom", "apartamentos", "vagos", "arvores", "rampa", "onibus", "bueiro", "esgoto", "comercio", "obras"];

export const unidade = (k: string) => (k === "densidade" ? " moradores por km²" : k.startsWith("c_") || k === "comercio" ? " por mil moradores" : "");

/** O que mais distingue o bairro: valores entre os 10% mais altos ou mais baixos da cidade. */
export function destaques(dados: AtlasData, id: string): Destaque[] {
  return CANDIDATOS.flatMap((k) => {
    const p = posicao(dados, id, k);
    if (!p || p.empates > 5) return [];
    if (/^c(rimes|_)/.test(k) && (dados.bairros[id].crimes_n as number) < 30) return [];
    const alto = p.maior <= p.menor;
    const lugar = alto ? p.maior : p.menor;
    return lugar <= p.total * 0.1 ? [{ k, alto, lugar, total: p.total }] : [];
  }).sort((x, y) => x.lugar - y.lugar).slice(0, 4);
}
