/** Índice gerado por pipeline/build.py. Trecho: [bairro, primeiro ímpar, último ímpar, primeiro par, último par]. */
export type Ruas = { bairros: string[]; ruas: [nome: string, trechos: number[][]][] };
export type Achado = { rua: string; bairro: string };

const TIPOS: Record<string, string> = { r: "rua", av: "avenida", al: "alameda", estr: "estrada", est: "estrada", rod: "rodovia", tv: "travessa", trav: "travessa", pc: "praca", pca: "praca" };
const TITULOS: Record<string, string> = { dr: "doutor", dra: "doutora", prof: "professor", profa: "professora", eng: "engenheiro", cel: "coronel", cap: "capitao", gen: "general", mal: "marechal", sgt: "sargento", pres: "presidente", gov: "governador", ver: "vereador", com: "comendador", pe: "padre", sta: "santa", sto: "santo", s: "sao", d: "dom" };
const DIAS: Record<string, string> = { 1: "primeiro", 3: "tres", 7: "sete", 9: "nove", 13: "treze", 14: "quatorze", 15: "quinze", 20: "vinte", 21: "vinte e um", 23: "vinte e tres", 24: "vinte e quatro", 25: "vinte e cinco", 28: "vinte e oito", 31: "trinta e um" };
const NOMES_DE_TIPO = new Set(Object.values(TIPOS));

const limpa = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9 ]/g, " ").trim().split(/\s+/).filter(Boolean);

/** Separa "R. Dr. Fulano, 123" em palavras por extenso e número. */
export function interpreta(busca: string): { palavras: string[]; numero: number | null } {
  let p = limpa(busca);
  let numero: number | null = null;
  const fim = p[p.length - 1];
  if (p.length > 1 && /^\d{1,5}$/.test(fim) && p.slice(0, -1).some((x) => !TIPOS[x] && !NOMES_DE_TIPO.has(x))) {
    numero = Number(fim);
    p = p.slice(0, -1);
  }
  const palavras = p.flatMap((x, i) => {
    if (i === 0 && TIPOS[x]) return [TIPOS[x]];
    // a última palavra pode estar incompleta: "com" pode ser o começo de "comercio"
    if (TITULOS[x] && i < p.length - 1) return [TITULOS[x]];
    if (DIAS[x] && p[i + 1] === "de") return DIAS[x].split(" ");
    return [x];
  });
  return { palavras, numero };
}

const prontos = new WeakMap<Ruas, string[][]>();
/** Nomes já normalizados: refazer isso a cada tecla seria o passo mais lento da busca. */
function nomes(indice: Ruas): string[][] {
  let n = prontos.get(indice);
  if (!n) prontos.set(indice, (n = indice.ruas.map(([rua]) => limpa(rua))));
  return n;
}

/** Ruas que têm todas as palavras buscadas; com número, só o bairro daquele trecho. */
export function procura(indice: Ruas, busca: string, limite = 8): { achados: Achado[]; varios: boolean } {
  const lida = interpreta(busca);
  const r = casa(indice, lida.palavras, lida.numero, limite);
  // "com" pode ser "comendador" ou só "com": sem resultado por extenso, tenta como foi escrito
  return r.achados.length ? r : casa(indice, limpa(busca), null, limite);
}

function casa(indice: Ruas, palavras: string[], numero: number | null, limite: number): { achados: Achado[]; varios: boolean } {
  if (palavras.filter((p) => !NOMES_DE_TIPO.has(p)).join("").length < 3) return { achados: [], varios: false };
  const frase = palavras.join(" ");
  const normais = nomes(indice);
  const casam = indice.ruas.flatMap(([rua, trechos], i) => {
    const nome = normais[i];
    if (!palavras.every((p) => nome.some((n) => n.startsWith(p)))) return [];
    const inteiro = nome.join(" "), semTipo = nome.slice(1).join(" ");
    const nota = inteiro === frase || semTipo === frase ? 0 : inteiro.startsWith(frase) || semTipo.startsWith(frase) ? 1 : 2;
    return [{ rua, trechos, nota }];
  }).sort((a, b) => a.nota - b.nota || a.rua.length - b.rua.length || a.rua.localeCompare(b.rua));

  const achados = casam.slice(0, limite).flatMap(({ rua, trechos }) =>
    (numero ? noNumero(trechos, numero) : trechos).map((t) => ({ rua, bairro: indice.bairros[t[0]] })));
  return { achados: achados.slice(0, limite), varios: !numero && casam.length > 0 && casam[0].trechos.length > 1 };
}

function noNumero(trechos: number[][], numero: number): number[][] {
  const i = numero % 2 ? 1 : 3;
  const distancia = (t: number[]) => (t[i + 1] === 0 ? Infinity : Math.max(t[i] - numero, numero - t[i + 1], 0));
  const menor = Math.min(...trechos.map(distancia));
  return menor === Infinity ? trechos : trechos.filter((t) => distancia(t) === menor);
}
