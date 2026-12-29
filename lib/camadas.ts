import type { AtlasData } from "./types";

export type Formato = "inteiro" | "decimal" | "pct" | "reais" | "variacao";
export type Camada = {
  id: string; nome: string; formato: Formato; explica: string; divergente?: boolean; vazio?: string;
  /** Quantidade, e não taxa: vai em círculos. Pintada por área, faria o bairro maior parecer ter mais. */
  conta?: boolean;
  /** Valor com significado próprio, que sempre separa duas classes. */
  marco?: number;
  /** Rampa própria, quando a cor do tema diria outra coisa. */
  rampa?: string[];
};
export type Tema = { id: string; nome: string; rampa: string[]; camadas: Camada[] };

// Convenção cartográfica: azul é água e verde é vegetação. Nenhum outro dado usa essas cores no mapa.
const AMEIXA = ["#f2d4e7", "#e6acd2", "#d581ba", "#b55b9a", "#8f3d78", "#622551"];
const VERMELHO = ["#fbdcd9", "#f7b3ae", "#f08480", "#dc5355", "#b52f36", "#7c1a22"];
const CINZA = ["#dadee3", "#bdc1c6", "#9ea2a6", "#7d8185", "#5d6165", "#3d4044"];
const OCRE = ["#efdac3", "#e1b989", "#ce9547", "#ae720a", "#845504", "#593803"];
const TERRACOTA = ["#f5d7c9", "#ecb297", "#de8962", "#be6438", "#974519", "#682b09"];
const VERDE = ["#d3efd3", "#a5dba6", "#6fc274", "#35a447", "#0b7f26", "#07551a"];
/** Queda em roxo e alta em vermelho. */
export const DIVERGENTE = ["#6c329f", "#a074d0", "#d2bced", "#f1f1f2", "#f7b3ae", "#dc5355", "#9c2630"];
/** Distâncias do zero, iguais para queda e alta. */
const CORTES_DIVERGENTES = [5, 15, 30];
/** Trama de "sem dado": hachura, para não parecer uma classe clara. */
export const SEM_DADO = { fundo: "#f6f6f6", linha: "#a3a3a3" };
export const ZERO = "#f0f0f0";
/** Fundo dos bairros quando o dado vai em círculos. */
export const BASE = "#e2e2e2";
export const INUNDACAO = [["alta", "Suscetibilidade alta", "#0b2a8a"], ["media", "Suscetibilidade média", "#3f74d9"]] as const;
export const RISCO = [["Muito alto", "Risco muito alto", "#c2410c"], ["Alto", "Risco alto", "#ffc21a"]] as const;

const POUCOS = "poucos moradores";
const porMil = "Ocorrências por ano para cada mil moradores.";

export const TEMAS: Tema[] = [
  {
    id: "pessoas", nome: "Pessoas", rampa: AMEIXA,
    camadas: [
      { id: "densidade", nome: "Densidade", formato: "inteiro", explica: "Moradores por km²." },
      { id: "populacao", nome: "População", formato: "inteiro", conta: true, explica: "Moradores contados no Censo 2022." },
      { id: "idade_mediana", nome: "Idade mediana", formato: "decimal", explica: "Metade dos moradores é mais nova e metade é mais velha. Estimada a partir das faixas etárias." },
      { id: "criancas", nome: "Crianças até 14 anos", formato: "pct", explica: "Parcela dos moradores com até 14 anos." },
      { id: "idosos", nome: "Idosos, 60 anos ou mais", formato: "pct", explica: "Parcela dos moradores com 60 anos ou mais." },
      { id: "envelhecimento", nome: "Idosos para cada 100 crianças", formato: "inteiro", marco: 100, explica: "Acima de 100, há mais gente com 60 anos ou mais do que crianças até 14." },
      { id: "pct_mulheres", nome: "Mulheres", formato: "pct", marco: 50, explica: "Parcela de mulheres entre os moradores." },
      { id: "alfabetizacao", nome: "Alfabetização", formato: "pct", explica: "Pessoas de 15 anos ou mais que sabem ler e escrever." },
    ],
  },
  {
    id: "crimes", nome: "Crimes", rampa: VERMELHO,
    camadas: [
      { id: "crimes_n", nome: "Total de ocorrências", formato: "inteiro", conta: true, explica: "Furtos, roubos, veículos, agressões e crimes contra a vida, sem dividir pela população." },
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
    id: "agua", nome: "Alagamento", rampa: CINZA,
    camadas: [
      { id: "inund_dom", nome: "Moradias em área inundável", formato: "pct", explica: "Domicílios dentro das manchas de suscetibilidade alta ou média à inundação." },
      { id: "inund_dom_n", nome: "Número de moradias em risco de inundação", formato: "inteiro", conta: true, explica: "Domicílios dentro das manchas de suscetibilidade alta ou média." },
      { id: "inund_area", nome: "Território inundável", formato: "pct", explica: "Parte da área do bairro com suscetibilidade alta ou média à inundação." },
      { id: "risco_setores", nome: "Áreas de risco mapeadas", formato: "inteiro", conta: true, explica: "Áreas de risco alto ou muito alto (inundação, deslizamento, erosão) vistoriadas em 2023." },
      { id: "bueiro", nome: "Ruas com bueiro", formato: "pct", explica: "Domicílios em trecho de rua com bueiro ou boca de lobo." },
    ],
  },
  {
    id: "moradia", nome: "Renda e moradia", rampa: OCRE,
    camadas: [
      { id: "renda", nome: "Renda média", formato: "reais", explica: "Rendimento mensal médio da pessoa responsável pelo domicílio, em valores de 2022." },
      { id: "moradores_dom", nome: "Moradores por domicílio", formato: "decimal", explica: "Média de pessoas em cada domicílio ocupado." },
      { id: "apartamentos", nome: "Apartamentos", formato: "pct", explica: "Domicílios ocupados que são apartamentos." },
      { id: "vagos", nome: "Domicílios vagos", formato: "pct", explica: "Domicílios sem morador na data do Censo." },
      { id: "obras", nome: "Endereços em obra", formato: "pct", explica: "Edificações em construção em relação ao total de moradias, em 2022." },
    ],
  },
  {
    id: "estrutura", nome: "Estrutura", rampa: TERRACOTA,
    camadas: [
      { id: "arvores", nome: "Ruas com árvores", formato: "pct", rampa: VERDE, explica: "Domicílios em trecho de rua com pelo menos uma árvore." },
      { id: "calcada", nome: "Ruas com calçada", formato: "pct", explica: "Domicílios em trecho de rua com calçada." },
      { id: "rampa", nome: "Rampa para cadeirante", formato: "pct", explica: "Domicílios em trecho de rua com rampa de acesso." },
      { id: "onibus", nome: "Ponto de ônibus na rua", formato: "pct", explica: "Domicílios em trecho de rua com ponto de ônibus." },
      { id: "esgoto", nome: "Esgoto ligado à rede", formato: "pct", explica: "Domicílios ligados à rede geral, direto ou por fossa." },
      { id: "escolas", nome: "Escolas", formato: "inteiro", conta: true, explica: "Estabelecimentos de ensino, públicos e privados." },
      { id: "saude", nome: "Locais de saúde", formato: "inteiro", conta: true, explica: "Inclui postos, hospitais, clínicas e consultórios particulares." },
      { id: "templos", nome: "Templos religiosos", formato: "inteiro", conta: true, explica: "Estabelecimentos religiosos de qualquer crença." },
      { id: "comercio", nome: "Comércio e serviços", formato: "decimal", explica: "Estabelecimentos de outras finalidades para cada mil moradores." },
    ],
  },
];

/** Camada que abre o site. */
export const PADRAO = TEMAS[0].camadas[0].id;

/** Rampa de cores da camada. */
export const rampaDe = (c: Camada & { tema: Tema }) => c.rampa ?? c.tema.rampa;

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
export type Escala = {
  /** Cor do bairro; null quando falta o dado, que aparece hachurado. */
  cor: (v: number | null | undefined) => string | null;
  classes: Classe[];
  temVazio: boolean;
  /** Só nas quantidades: círculos com área proporcional ao valor. */
  circulos?: { cor: string; raio: (v: number) => number; marcas: { raio: number; rotulo: string }[]; temZero: boolean };
};

/** Quantidades em círculos: a área cresce com o valor, e o tamanho é o mesmo em qualquer zoom, para a legenda valer sempre. */
function emCirculos(vals: number[], c: Camada & { tema: Tema }, temVazio: boolean, limite: number): Escala {
  const max = vals[vals.length - 1];
  const maior = Math.min(limite, 6 * Math.sqrt(max));
  const raio = (v: number) => (v > 0 ? Math.max(1.5, maior * Math.sqrt(v / max)) : 0);
  const redondo = (v: number) => {
    const p = 10 ** Math.floor(Math.log10(v));
    return p * [5, 2, 1].find((k) => k * p <= v)!;
  };
  const marcas = [...new Set((max < 5 ? [max, 1] : [max, max / 5, max / 25]).filter((v) => v >= 1).map(redondo))].map((v) => ({ raio: raio(v), rotulo: formata(v, c.formato) }));
  return { cor: (v) => (v == null ? null : BASE), classes: [], temVazio, circulos: { cor: rampaDe(c)[4], raio, marcas, temZero: vals[0] === 0 } };
}

/**
 * Taxas e médias em até seis classes, com quantidade parecida de bairros.
 * A classe sai do valor arredondado como aparece na tela, então os rótulos não se sobrepõem.
 */
export function escala(dados: AtlasData, id: string, maiorCirculo = 26): Escala {
  const c = CAMADAS[id];
  const passo = c.formato === "decimal" || c.formato === "pct" ? 0.1 : 1;
  // toPrecision tira o resíduo binário: 1,15 tem de virar 1,2, como na tela
  const arred = (v: number, p = passo) => Number((Math.round(Number((v / p).toPrecision(12))) * p).toFixed(1));
  // o que é maior que zero nunca cai na classe "nenhum"
  const naTela = (v: number) => (v > 0 ? Math.max(passo, arred(v)) : arred(v));
  const todos = Object.values(dados.bairros).map((b) => b[id] as number | null);
  const vals = todos.filter((v): v is number => v !== null).map(naTela).sort((a, b) => a - b);
  const temVazio = vals.length < todos.length;
  const f = (x: number) => formata(x, c.formato);
  if (c.conta) return emCirculos(vals, c, temVazio, maiorCirculo);
  if (c.divergente) {
    const [a, b, d] = CORTES_DIVERGENTES;
    const cor = (v?: number | null) => (v == null ? null : DIVERGENTE[3 + Math.sign(v) * CORTES_DIVERGENTES.filter((x) => Math.abs(naTela(v)) >= x).length]);
    const faixas = (nome: string) => [`${nome} de ${d}% ou mais`, `${nome} de ${b}% a ${d - 1}%`, `${nome} de ${a}% a ${b - 1}%`];
    const rotulos = [...faixas("queda"), `até ${a - 1}% para mais ou para menos`, ...faixas("alta").reverse()];
    return { cor, classes: DIVERGENTE.map((cor, i) => ({ cor, rotulo: rotulos[i] })), temVazio };
  }
  // o zero vira classe própria quando é comum
  const zeroProprio = vals.filter((v) => v === 0).length > vals.length * 0.15;
  const base = zeroProprio ? vals.filter((v) => v > 0) : vals;
  const rampa = zeroProprio ? rampaDe(c).slice(1) : rampaDe(c);
  const maximo = base[base.length - 1];
  const quantis = rampa.slice(1).map((_, i) => {
    const v = base[Math.floor(((i + 1) / rampa.length) * base.length)];
    return passo === 1 ? arred(v, v >= 1000 ? 100 : v >= 200 ? 10 : 1) : v;
  });
  if (c.marco !== undefined) {
    const longe = quantis.map((x) => Math.abs(x - c.marco!));
    quantis[longe.indexOf(Math.min(...longe))] = c.marco;
  }
  const cortes: number[] = [];
  for (const x of quantis) {
    const antes = cortes[cortes.length - 1] ?? -Infinity;
    // perto dos 100%, menos de um ponto de diferença não justifica outra cor
    const folga = c.formato === "pct" && x > 50 ? 1 : passo;
    if (x > base[0] && x <= maximo && x - antes >= folga - 1e-9) cortes.push(x);
  }
  // com menos cortes que cores, espalha as cores pela rampa inteira
  const cores = Array.from({ length: cortes.length + 1 }, (_, i) =>
    rampa[cortes.length ? Math.round((i / cortes.length) * (rampa.length - 1)) : rampa.length - 1]);
  const cor = (v?: number | null) => {
    if (v == null) return null;
    const x = naTela(v);
    return zeroProprio && x === 0 ? ZERO : cores[cortes.filter((k) => x >= k).length];
  };
  const classes = cores.map((cor, i) => {
    if (i === cortes.length) {
      const de = cortes[i - 1] ?? base[0];
      return { cor, rotulo: de === maximo ? f(de) : `${f(de)} ou mais` };
    }
    const ate = arred(cortes[i] - passo);
    if (i === 0) return { cor, rotulo: zeroProprio ? `até ${f(ate)}` : `menos de ${f(cortes[0])}` };
    return { cor, rotulo: cortes[i - 1] === ate ? f(ate) : `${f(cortes[i - 1])} a ${f(ate)}` };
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
