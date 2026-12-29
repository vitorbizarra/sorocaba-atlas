"use client";

import { useMemo, useState } from "react";
import type { AtlasData, Risco } from "@/lib/types";
import { CAMADAS, formata, mostra, posicao } from "@/lib/camadas";
import { mesesComparados, periodo } from "@/lib/periodo";
import { BarrasCrimes, Mensal, Periodos, Piramide } from "./Graficos";

const DESTAQUES = ["renda", "idosos", "criancas", "densidade", "crimes", "c_roubo", "c_veiculo", "c_agressao", "inund_dom", "apartamentos", "vagos", "arvores", "rampa", "onibus", "bueiro", "esgoto", "comercio", "obras"];

const unidade = (k: string) => (k === "densidade" ? " moradores por km²" : k.startsWith("c_") || k === "comercio" ? " por mil moradores" : "");

export default function Bairro({ dados, id, riscos, aoFechar }: { dados: AtlasData; id: string; riscos: Risco[]; aoFechar: () => void }) {
  const [com, setCom] = useState("");
  const b = dados.bairros[id];
  const ref = com ? dados.bairros[com] : dados.cidade;
  const v = (k: string) => b[k] as number | null;
  const opcoes = useMemo(() => Object.entries(dados.bairros).filter(([k]) => k !== id).sort((a, z) => a[1].nome.localeCompare(z[1].nome)), [dados, id]);

  // o que mais distingue o bairro: valores entre os 10% mais altos ou mais baixos
  const destaques = useMemo(() => DESTAQUES.flatMap((k) => {
    const p = posicao(dados, id, k);
    if (!p || p.empates > 5) return [];
    if (/^c(rimes|_)/.test(k) && (b.crimes_n as number) < 30) return [];
    const alto = p.maior <= p.menor;
    const lugar = alto ? p.maior : p.menor;
    return lugar <= p.total * 0.1 ? [{ k, alto, lugar, total: p.total }] : [];
  }).sort((x, y) => x.lugar - y.lugar).slice(0, 4), [dados, id, b]);

  const linha = (k: string) => <Linha key={k} k={k} v={v(k)} r={ref[k] as number | null} />;
  const cabeca = <thead><tr><th scope="col" className="oculto">Dado</th><th scope="col">Aqui</th><th scope="col">{com ? ref.nome : "Sorocaba"}</th></tr></thead>;
  const poucos = (v("crimes_n") ?? 0) < 30;
  const semTaxa = v("crimes") === null;
  const variacao = v("crimes_var");
  const comercial = (v("comercio") ?? 0) > 150;

  return (
    <article className="bairro">
      <button type="button" className="link" onClick={aoFechar}>Voltar à lista de bairros</button>
      <div className="placa"><h2>{b.nome}</h2><p>{formata(v("populacao"), "inteiro")} moradores</p></div>

      {destaques.length > 0 && (
        <ul className="destaques">
          {destaques.map((d) => (
            <li key={d.k}><strong>{CAMADAS[d.k].nome}: {formata(v(d.k), CAMADAS[d.k].formato)}{unidade(d.k)}</strong> {d.lugar === 1 ? "" : `${d.lugar}º `}{d.alto ? "maior" : "menor"} valor entre {d.total} bairros</li>
          ))}
        </ul>
      )}

      <label className="comparar">Comparar com
        <select value={com} onChange={(e) => setCom(e.target.value)}>
          <option value="">Sorocaba inteira</option>
          {opcoes.map(([k, o]) => <option key={k} value={k}>{o.nome}</option>)}
        </select>
      </label>

      <section>
        <h3>Quem mora aqui</h3>
        <Piramide b={b} />
        <table>{cabeca}<tbody>{["idade_mediana", "criancas", "idosos", "pct_mulheres", "densidade", "alfabetizacao"].map(linha)}</tbody></table>
      </section>

      <section>
        <h3>Crimes</h3>
        <p className="nota">Boletins de {periodo(dados.meta)}.</p>
        {poucos && <p className="alerta">São poucos registros. Uma ocorrência a mais ou a menos já muda bastante os números.</p>}
        {!poucos && comercial && !semTaxa && <p className="alerta">Há muito comércio e pouca gente morando aqui. A taxa por morador fica alta porque não conta quem só circula pelo bairro.</p>}
        <BarrasCrimes b={b} />
        {semTaxa ? (
          <p className="nota">Com menos de {formata(dados.meta.minPopTaxa, "inteiro")} moradores, a taxa por morador distorce a comparação. Por isso, aqui só aparecem os totais.</p>
        ) : (
          <>
            <table>{cabeca}<tbody>{["crimes", "c_furto", "c_roubo", "c_veiculo", "c_agressao"].map(linha)}</tbody></table>
            <p className="nota">Taxas por ano para cada mil moradores.</p>
          </>
        )}
        <Mensal valores={b.mensal} meses={dados.meta.meses} />
        {variacao !== null && <p>De {mesesComparados(dados.meta)}, os crimes {variacao > 0 ? "subiram" : variacao < 0 ? "caíram" : "ficaram iguais"}{variacao !== 0 && ` ${Math.abs(variacao)}%`} de {dados.meta.comparacao.de} para {dados.meta.comparacao.para}.</p>}
        <h4>Horário das ocorrências</h4>
        <Periodos b={b} />
      </section>

      <section>
        <h3>Alagamento e risco</h3>
        <p>{(v("inund_dom_n") ?? 0) > 0
          ? `${formata(v("inund_dom_n"), "inteiro")} domicílios ficam em área com chance alta ou média de inundação.`
          : (v("inund_area") ?? 0) > 0 ? "Parte do bairro é inundável, mas nenhum domicílio foi localizado dentro da mancha." : "Nenhuma parte do bairro está nas manchas de inundação alta ou média."}</p>
        <table>{cabeca}<tbody>{["inund_dom", "inund_area", "bueiro"].map(linha)}</tbody></table>
        {riscos.map((r) => (
          <details key={r.id}>
            <summary>{r.tipo}, risco {r.grau.toLowerCase()}: {r.local}</summary>
            <p>{r.descricao}</p>
            <p className="nota">Cerca de {r.domicilios} domicílios e {r.pessoas} pessoas. Vistoria de {r.data.split("-").reverse().join("/")}.</p>
          </details>
        ))}
      </section>

      <section>
        <h3>Renda e moradia</h3>
        <table>{cabeca}<tbody>{["renda", "moradores_dom", "apartamentos", "vagos", "obras"].map(linha)}</tbody></table>
      </section>

      <section>
        <h3>Estrutura e serviços</h3>
        <table>{cabeca}<tbody>{["arvores", "calcada", "rampa", "onibus", "esgoto", "escolas", "saude", "templos", "comercio"].map(linha)}</tbody></table>
      </section>
    </article>
  );
}

function Linha({ k, v, r }: { k: string; v: number | null; r: number | null }) {
  const c = CAMADAS[k];
  return <tr><th scope="row" title={c.explica}>{c.nome}</th><td>{mostra(k, v)}</td><td>{mostra(k, r)}</td></tr>;
}
