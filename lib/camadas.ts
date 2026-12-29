import type { AtlasData } from "./types";

export type Formato = "inteiro" | "decimal" | "pct" | "reais" | "variacao";
export type Camada = { id: string; nome: string; formato: Formato; explica: string; divergente?: boolean; vazio?: string };
export type Tema = { id: string; nome: string; rampa: string[]; camadas: Camada[] };

const AZUL = ["#cce3fd", "#9dc8f7", "#6aabf1", "#338ced", "#2370cd", "#0f4a96"];
const VERDE = ["#d3efd3", "#a5dba6", "#6fc274", "#35a447", "#0b7f26", "#07551a"];
const VERMELHO = ["#fbdcd9", "#f7b3ae", "#f08480", "#dc5355", "#b52f36", "#7c1a22"];
const AGUA = ["#cdeee8", "#97dccf", "#55c2b1", "#1ea192", "#0b7a70", "#06524c"];
const VIOLETA = ["#e3ddfb", "#c5baf5", "#a193ee", "#7d68e3", "#5d42c8", "#3f2a94"];
export const DIVERGENTE = ["#1757ac", "#519ced", "#b6d5f8", "#e6e8eb", "#f7b3ae", "#dc5355", "#7c1a22"];
export const CORTES_DIVERGENTES = [-30, -15, -5, 5, 15, 30];
export const SEM_DADO = "#d5dbe2";
export const ZERO = "#eef1f4";

const POUCOS = "poucos moradores";
const porMil = "Ocorrências por ano para cada mil moradores.";

export const TEMAS: Tema[] = [
  {
    id: "pessoas", nome: "Pessoas", rampa: AZUL,
    camadas: [
      { id: "densidade", nome: "Densidade", formato: "inteiro", explica: "Moradores por km²." },
      { id: "populacao", nome: "População", formato: "inteiro", explica: "Moradores contados no Censo 2022." },
      { id: "idade_mediana", nome: "Idade mediana", formato: "decimal", explica: "Metade dos moradores é mais nova e metade é mais velha. Estimada a partir das faixas etárias." },
      { id: "criancas", nome: "Crianças até 14 anos", formato: "pct", explica: "Parcela dos moradores com até 14 anos." },
      { id: "idosos", nome: "Idosos, 60 anos ou mais", formato: "pct", explica: "Parcela dos moradores com 60 anos ou mais." },
      { id: "envelhecimento", nome: "Idosos para cada 100 crianças", formato: "inteiro", explica: "Acima de 100, há mais gente com 60 anos ou mais do que crianças até 14." },
      { id: "pct_mulheres", nome: "Mulheres", formato: "pct", explica: "Parcela de mulheres entre os moradores." },
      { id: "alfabetizacao", nome: "Alfabetização", formato: "pct", explica: "Pessoas de 15 anos ou mais que sabem ler e escrever." },
    ],
  },
  {
    id: "crimes", nome: "Crimes", rampa: VERMELHO,
    camadas: [
      { id: "crimes_n", nome: "Total de ocorrências", formato: "inteiro", explica: "Furtos, roubos, veículos, agressões e crimes contra a vida, sem dividir pela população." },
      { id: "crimes", nome: "Crimes por mil moradores", formato: "decimal", vazio: POUCOS, explica: porMil + " Soma furtos, roubos, veículos, agressões e crimes contra a vida." },
      { id: "crimes_var", nome: "Variação de {de} para {para}", formato: "variacao", divergente: true, vazio: "poucos registros", explica: "{meses} de cada ano. Só aparece em bairros com 50 ou mais registros em {de}." },
      { id: "c_furto", nome: "Furtos", formato: "decimal", vazio: POUCOS, explica: porMil + " Não inclui veículos." },
      { id: "c_roubo", nome: "Roubos", formato: "decimal", vazio: POUCOS, explica: porMil + " Não inclui veículos." },
      { id: "c_veiculo", nome: "Furto e roubo de veículos", formato: "decimal", vazio: POUCOS, explica: porMil },
      { id: "c_agressao", nome: "Agressões", formato: "decimal", vazio: POUCOS, explica: porMil + " Lesão corporal dolosa." },
      { id: "c_vida", nome: "Crimes contra a vida", formato: "decimal", vazio: POUCOS, explica: porMil + " Homicídios, tentativas, latrocínios e lesões seguidas de morte." },
      { id: "c_transito", nome: "Vítimas no trânsito", formato: "decimal", vazio: POUCOS, explica: porMil + " Acidentes com feridos ou mortos registrados em boletim." },
      { id: "c_drogas", nome: "Drogas e armas", formato: "decimal", vazio: POUCOS, explica: porMil + " Reflete onde a polícia atua, e não só onde o crime acontece." },
    ],
  },
  {
    id: "agua", nome: "Alagamento", rampa: AGUA,
    camadas: [
      { id: "inund_dom", nome: "Moradias em área inundável", formato: "pct", explica: "Domicílios dentro das manchas de suscetibilidade alta ou média à inundação." },
      { id: "inund_dom_n", nome: "Número de moradias em risco de inundação", formato: "inteiro", explica: "Domicílios dentro das manchas de suscetibilidade alta ou média." },
      { id: "inund_area", nome: "Território inundável", formato: "pct", explica: "Parte da área do bairro com suscetibilidade alta ou média à inundação." },
      { id: "risco_setores", nome: "Áreas de risco mapeadas", formato: "inteiro", explica: "Áreas de risco alto ou muito alto (inundação, deslizamento, erosão) vistoriadas em 2023." },
      { id: "bueiro", nome: "Ruas com bueiro", formato: "pct", explica: "Domicílios em trecho de rua com bueiro ou boca de lobo." },
    ],
  },
  {
    id: "moradia", nome: "Renda e moradia", rampa: VERDE,
    camadas: [
      { id: "renda", nome: "Renda média", formato: "reais", explica: "Rendimento mensal médio da pessoa responsável pelo domicílio, em valores de 2022." },
      { id: "moradores_dom", nome: "Moradores por domicílio", formato: "decimal", explica: "Média de pessoas em cada domicílio ocupado." },
      { id: "apartamentos", nome: "Apartamentos", formato: "pct", explica: "Domicílios ocupados que são apartamentos." },
      { id: "vagos", nome: "Domicílios vagos", formato: "pct", explica: "Domicílios sem morador na data do Censo." },
      { id: "obras", nome: "Endereços em obra", formato: "pct", explica: "Edificações em construção em relação ao total de moradias, em 2022." },
    ],
  },
  {
    id: "estrutura", nome: "Estrutura", rampa: VIOLETA,
    camadas: [
      { id: "arvores", nome: "Ruas com árvores", formato: "pct", explica: "Domicílios em trecho de rua com pelo menos uma árvore." },
      { id: "calcada", nome: "Ruas com calçada", formato: "pct", explica: "Domicílios em trecho de rua com calçada." },
      { id: "rampa", nome: "Rampa para cadeirante", formato: "pct", explica: "Domicílios em trecho de rua com rampa de acesso." },
      { id: "onibus", nome: "Ponto de ônibus na rua", formato: "pct", explica: "Domicílios em trecho de rua com ponto de ônibus." },
      { id: "esgoto", nome: "Esgoto ligado à rede", formato: "pct", explica: "Domicílios ligados à rede geral, direto ou por fossa." },
      { id: "escolas", nome: "Escolas", formato: "inteiro", explica: "Estabelecimentos de ensino, públicos e privados." },
      { id: "saude", nome: "Locais de saúde", formato: "inteiro", explica: "Inclui postos, hospitais, clínicas e consultórios particulares." },
      { id: "templos", nome: "Templos religiosos", formato: "inteiro", explica: "Estabelecimentos religiosos de qualquer crença." },
      { id: "comercio", nome: "Comércio e serviços", formato: "decimal", explica: "Estabelecimentos de outras finalidades para cada mil moradores." },
    ],
  },
];

/** Camada que abre o site. */
export const PADRAO = TEMAS[0].camadas[0].id;

export const CAMADAS = Object.fromEntries(TEMAS.flatMap((t) => t.camadas.map((c) => [c.id, { ...c, tema: t }])));

export const CRIMES: [string, string][] = [
  ["furto", "Furtos"], ["agressao", "Agressões"], ["veiculo", "Furto e roubo de veículos"], ["roubo", "Roubos"],
  ["transito", "Vítimas no trânsito"], ["drogas", "Drogas e armas"], ["vida", "Crimes contra a vida"],
];

const nf = (d: number) => new Intl.NumberFormat("pt-BR", { maximumFractionDigits: d });
const n0 = nf(0), n1 = nf(1);

export function formata(v: number | null | undefined, f: Formato): string {
  if (v === null || v === undefined) return "sem dado";
  if (f === "inteiro") return n0.format(v);
  if (f === "decimal") return v > 0 && v < 0.05 ? "menos de 0,1" : n1.format(v);
  if (f === "pct") return (v > 0 && v < 0.05 ? "menos de 0,1" : n1.format(v)) + "%";
  if (f === "reais") return "R$ " + n0.format(v);
  return (v > 0 ? "+" : v < 0 ? "−" : "") + n0.format(Math.abs(v)) + "%";
}

/** Valor pronto para a tela; quando falta, diz por quê. */
export function mostra(id: string, v: number | null | undefined): string {
  const c = CAMADAS[id];
  return v == null ? c.vazio ?? "sem dado" : formata(v, c.formato);
}

export type Classe = { cor: string; rotulo: string };
export type Escala = { cor: (v: number | null | undefined) => string; classes: Classe[]; temVazio: boolean };

/** Seis classes com quantidade parecida de bairros. O zero vira classe própria quando é comum. */
export function escala(dados: AtlasData, id: string): Escala {
  const c = CAMADAS[id];
  const todos = Object.values(dados.bairros).map((b) => b[id] as number | null);
  const vals = todos.filter((v): v is number => v !== null).sort((a, b) => a - b);
  const temVazio = vals.length < todos.length;
  if (c.divergente) {
    const k = CORTES_DIVERGENTES;
    const cor = (v?: number | null) => (v == null ? SEM_DADO : DIVERGENTE[k.filter((x) => v >= x).length]);
    const f = (x: number) => formata(x, c.formato);
    const classes = DIVERGENTE.map((cor, i) => ({
      cor, rotulo: i === 0 ? `queda maior que 30%` : i === k.length ? `alta de 30% ou mais` : `${f(k[i - 1])} a ${f(k[i])}`,
    }));
    return { cor, classes, temVazio };
  }
  const zeros = vals.filter((v) => v === 0).length;
  const zeroProprio = zeros > vals.length * 0.15;
  const base = zeroProprio ? vals.filter((v) => v > 0) : vals;
  const rampa = zeroProprio ? c.tema.rampa.slice(1) : c.tema.rampa;
  const inteiro = c.formato === "inteiro" || c.formato === "reais";
  const arred = (v: number) => {
    if (!inteiro) return Math.round(v * 10) / 10;
    const p = v >= 1000 ? 100 : v >= 200 ? 10 : 1;
    return Math.round(v / p) * p;
  };
  const cortes = [...new Set(rampa.slice(1).map((_, i) => arred(base[Math.floor(((i + 1) / rampa.length) * base.length)])))]
    .filter((x) => x > base[0] && x <= base[base.length - 1]);
  // com menos cortes que cores, espalha as cores pela rampa inteira
  const cores = Array.from({ length: cortes.length + 1 }, (_, i) =>
    rampa[cortes.length ? Math.round((i / cortes.length) * (rampa.length - 1)) : rampa.length - 1]);
  const cor = (v?: number | null) =>
    v == null ? SEM_DADO : zeroProprio && v === 0 ? ZERO : cores[cortes.filter((x) => v >= x).length];
  const f = (x: number) => formata(x, c.formato);
  const passo = c.formato === "inteiro" && base[base.length - 1] < 200;
  const classes = cores.map((cor, i) => {
    if (i === cortes.length) return { cor, rotulo: `${f(cortes[i - 1] ?? base[0])} ou mais` };
    if (i === 0 && !zeroProprio) return { cor, rotulo: `menos de ${f(cortes[0])}` };
    const de = i === 0 ? base[0] : cortes[i - 1];
    const ate = passo ? cortes[i] - 1 : cortes[i];
    return { cor, rotulo: de === ate ? f(de) : `${f(de)} a ${f(ate)}` };
  });
  if (zeroProprio) classes.unshift({ cor: ZERO, rotulo: "nenhum" });
  return { cor, classes, temVazio };
}

/** Posição do bairro, do maior para o menor valor. */
export function posicao(dados: AtlasData, bairro: string, id: string) {
  const v = dados.bairros[bairro][id] as number | null;
  if (v === null) return null;
  const vals = Object.values(dados.bairros).map((b) => b[id] as number | null).filter((x): x is number => x !== null);
  return { maior: vals.filter((x) => x > v).length + 1, menor: vals.filter((x) => x < v).length + 1, total: vals.length, empates: vals.filter((x) => x === v).length };
}

export const semAcento = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
