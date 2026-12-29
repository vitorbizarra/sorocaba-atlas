import type { Camada, Tema } from "./camadas";
import type { Meta } from "./types";

const MESES = ["janeiro", "fevereiro", "março", "abril", "maio", "junho", "julho", "agosto", "setembro", "outubro", "novembro", "dezembro"];

/** "janeiro de 2025 a outubro de 2026" */
export function periodo(meta: Meta): string {
  const f = (s: string) => {
    const [a, m] = s.split("-");
    return `${MESES[+m - 1]} de ${a}`;
  };
  return `${f(meta.meses[0])} a ${f(meta.meses[meta.meses.length - 1])}`;
}

/** "jan/2025 a out/2026" */
export function periodoCurto(meta: Meta): string {
  const f = (s: string) => {
    const [a, m] = s.split("-");
    return `${MESES[+m - 1].slice(0, 3)}/${a}`;
  };
  return `${f(meta.meses[0])} a ${f(meta.meses[meta.meses.length - 1])}`;
}

/** De quando é o dado da camada, para mostrar ao lado dele. */
export function quando(c: Camada & { tema: Tema }, meta: Meta): string {
  if (c.id === "crimes_var") return `${mesesComparados(meta)}, ${meta.comparacao.de} e ${meta.comparacao.para}`;
  if (c.tema.id === "crimes") return periodoCurto(meta);
  if (c.id === "risco_setores") return "vistoria de out/2023";
  if (c.id === "inund_area") return "mapa do relevo, sem período";
  if (c.id === "inund_dom" || c.id === "inund_dom_n") return "Censo 2022 e mapa do relevo";
  return "Censo 2022";
}

/** Meses usados na comparação entre os dois últimos anos: "janeiro a outubro" */
export function mesesComparados(meta: Meta): string {
  const m = meta.comparacao.meses;
  const [a, b] = [MESES[m[0] - 1], MESES[m[m.length - 1] - 1]];
  return a === b ? a : `${a} a ${b}`;
}

/** Troca {de}, {para} e {meses} pelos valores dos dados carregados. */
export function comPeriodo(texto: string, meta: Meta): string {
  const m = mesesComparados(meta);
  return texto
    .replaceAll("{de}", String(meta.comparacao.de))
    .replaceAll("{para}", String(meta.comparacao.para))
    .replaceAll("{meses}", m[0].toUpperCase() + m.slice(1));
}
