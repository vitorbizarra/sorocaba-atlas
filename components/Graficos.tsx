"use client";

import { useState } from "react";
import type { Lugar } from "@/lib/types";
import { CRIMES } from "@/lib/camadas";
import Num from "./Num";

const n0 = new Intl.NumberFormat("pt-BR", { maximumFractionDigits: 0 });
const n1 = new Intl.NumberFormat("pt-BR", { maximumFractionDigits: 1 });
const FAIXAS = ["0 a 4", "5 a 9", "10 a 14", "15 a 19", "20 a 24", "25 a 29", "30 a 39", "40 a 49", "50 a 59", "60 a 69", "70 ou mais"];
const MES = ["jan", "fev", "mar", "abr", "mai", "jun", "jul", "ago", "set", "out", "nov", "dez"];

export function Piramide({ b }: { b: Lugar }) {
  const total = [...b.homens, ...b.mulheres].reduce<number>((s, v) => s + (v ?? 0), 0);
  if (!total) return <p className="nota">O IBGE não divulga as faixas etárias deste bairro para proteger o sigilo.</p>;
  const max = Math.max(...b.homens.map((v) => v ?? 0), ...b.mulheres.map((v) => v ?? 0));
  return (
    <div className="piramide">
      <div className="piramide-topo"><span><i style={{ background: "var(--homens)" }} />Homens</span><span>Idade</span><span><i style={{ background: "var(--mulheres)" }} />Mulheres</span></div>
      {FAIXAS.map((_, j) => {
        const i = FAIXAS.length - 1 - j;
        const h = b.homens[i] ?? 0, m = b.mulheres[i] ?? 0;
        const t = `${FAIXAS[i]} anos: ${n0.format(h)} homens e ${n0.format(m)} mulheres (${n1.format(((h + m) / total) * 100)}% do bairro)`;
        return (
          <div className="piramide-linha" key={i} data-dica={t} tabIndex={0} aria-label={t}>
            <span className="lado esq"><b style={{ width: `${(h / max) * 100}%` }} /></span>
            <span className="faixa"><Num>{FAIXAS[i]}</Num></span>
            <span className="lado dir"><b style={{ width: `${(m / max) * 100}%` }} /></span>
          </div>
        );
      })}
    </div>
  );
}

export function BarrasCrimes({ b }: { b: Lugar }) {
  const linhas = CRIMES.map(([k, nome]) => ({ nome, v: b.tipos[k] ?? 0 })).sort((x, y) => y.v - x.v);
  const max = Math.max(1, ...linhas.map((l) => l.v));
  return (
    <ul className="barras">
      {linhas.map((l) => (
        <li key={l.nome}><span>{l.nome}</span><span className="trilho"><b style={{ width: `${(l.v / max) * 100}%` }} /></span><span className="num">{n0.format(l.v)}</span></li>
      ))}
    </ul>
  );
}

export function Periodos({ b }: { b: Lugar }) {
  const nomes = ["Madrugada", "Manhã", "Tarde", "Noite"];
  const horas = ["0h às 6h", "6h às 12h", "12h às 18h", "18h às 24h"];
  const t = b.periodos.reduce((a, c) => a + c, 0) || 1;
  const max = Math.max(1, ...b.periodos);
  return (
    <div className="periodos">
      {nomes.map((n, i) => (
        <div key={n} data-dica={`${n}, ${horas[i]}: ${n0.format(b.periodos[i])} ocorrências`} tabIndex={0} aria-label={`${n}: ${b.periodos[i]}`}>
          <span className="num">{n0.format((b.periodos[i] / t) * 100)}%</span>
          <span className="coluna"><b style={{ height: `${(b.periodos[i] / max) * 100}%` }} /></span>
          <span>{n}</span>
        </div>
      ))}
    </div>
  );
}

export function Mensal({ valores, meses }: { valores: number[]; meses: string[] }) {
  const [i, setI] = useState<number | null>(null);
  const L = 340, A = 110, e = 26, base = A - 18, topo = 10;
  const max = Math.max(4, ...valores);
  const x = (k: number) => e + (k / (valores.length - 1)) * (L - e - 8);
  const y = (v: number) => base - (v / max) * (base - topo);
  const nome = (k: number) => { const [a, m] = meses[k].split("-"); return `${MES[+m - 1]}/${a.slice(2)}`; };
  const pontos = valores.map((v, k) => `${x(k)},${y(v)}`).join(" ");
  const mover = (ev: React.PointerEvent<SVGSVGElement>) => {
    const r = ev.currentTarget.getBoundingClientRect();
    const px = ((ev.clientX - r.left) / r.width) * L;
    setI(Math.max(0, Math.min(valores.length - 1, Math.round(((px - e) / (L - e - 8)) * (valores.length - 1)))));
  };
  return (
    <div className="mensal">
      <p className="mensal-leitura">{i === null ? "Crimes por mês" : <Num>{`${nome(i)}: ${n0.format(valores[i])} ${valores[i] === 1 ? "crime" : "crimes"}`}</Num>}</p>
      <svg viewBox={`0 0 ${L} ${A}`} onPointerMove={mover} onPointerLeave={() => setI(null)} role="img" aria-label={`Crimes por mês, de ${nome(0)} a ${nome(meses.length - 1)}`}>
        {[0, max].map((v) => <g key={v}><line x1={e} x2={L - 8} y1={y(v)} y2={y(v)} stroke="var(--linha)" /><text x={e - 6} y={y(v) + 4} textAnchor="end">{n0.format(v)}</text></g>)}
        <polyline points={pontos} fill="none" stroke="var(--crime)" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
        {i !== null && <><line x1={x(i)} x2={x(i)} y1={topo} y2={base} stroke="var(--tinta-2)" /><circle cx={x(i)} cy={y(valores[i])} r="4.5" fill="var(--crime)" stroke="#fff" strokeWidth="2" /></>}
        {meses.map((_, k) => ((k % 6 === 0 && k < meses.length - 4) || k === meses.length - 1) && <text key={k} x={x(k)} y={A - 3} textAnchor={k === 0 ? "start" : k === meses.length - 1 ? "end" : "middle"}>{nome(k)}</text>)}
      </svg>
    </div>
  );
}
