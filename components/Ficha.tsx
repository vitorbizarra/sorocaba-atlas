import type { Lugar, Meta, Risco } from "@/lib/types";
import { CAMADAS, formata, mostra } from "@/lib/camadas";
import { unidade, type Destaque } from "@/lib/destaques";
import { mesesComparados, periodo, quando } from "@/lib/periodo";
import { BarrasCrimes, Mensal, Periodos, Piramide } from "./Graficos";
import Num from "./Num";

export function Destaques({ b, itens, meta }: { b: Lugar; itens: Destaque[]; meta: Meta }) {
  if (!itens.length) return null;
  return (
    <ul className="destaques">
      {itens.map((d) => (
        <li key={d.k}><strong>{CAMADAS[d.k].nome}: <Num>{formata(b[d.k] as number | null, CAMADAS[d.k].formato) + unidade(d.k)}</Num></strong> {d.lugar === 1 ? "" : `${d.lugar}º `}{d.alto ? "maior" : "menor"} valor entre {d.total} bairros ({quando(CAMADAS[d.k], meta)})</li>
      ))}
    </ul>
  );
}

type Props = { b: Lugar; outro: Lugar; nomeOutro: string; meta: Meta; riscos: Risco[]; titulo?: "h2" | "h3" };

/** Todas as seções de dados de um bairro, comparadas com a cidade ou com outro bairro. */
export default function Ficha({ b, outro, nomeOutro, meta, riscos, titulo: Titulo = "h3" }: Props) {
  const v = (k: string) => b[k] as number | null;
  const linha = (k: string) => <Linha key={k} k={k} v={v(k)} r={outro[k] as number | null} />;
  const cabeca = <thead><tr><th scope="col"><span className="oculto">Dado</span></th><th scope="col">Aqui</th><th scope="col">{nomeOutro}</th></tr></thead>;
  const poucos = (v("crimes_n") ?? 0) < 30;
  const semTaxa = v("crimes") === null;
  const variacao = v("crimes_var");
  const comercial = (v("comercio") ?? 0) > 150;

  return (
    <>
      <section>
        <Titulo className="secao">Quem mora aqui</Titulo>
        <p className="nota">Censo 2022.</p>
        <Piramide b={b} />
        <table>{cabeca}<tbody>{["idade_mediana", "criancas", "idosos", "pct_mulheres", "densidade", "alfabetizacao"].map(linha)}</tbody></table>
      </section>

      <section>
        <Titulo className="secao">Crimes</Titulo>
        <p className="nota">Boletins de {periodo(meta)}.</p>
        {poucos && <p className="alerta">São poucos registros. Uma ocorrência a mais ou a menos já muda bastante os números.</p>}
        {!poucos && comercial && !semTaxa && <p className="alerta">Há muito comércio e pouca gente morando aqui. A taxa por morador fica alta porque não conta quem só circula pelo bairro.</p>}
        <BarrasCrimes b={b} />
        {semTaxa ? (
          <p className="nota">Com menos de {formata(meta.minPopTaxa, "inteiro")} moradores, a taxa por morador distorce a comparação. Por isso, aqui só aparecem os totais.</p>
        ) : (
          <>
            <table>{cabeca}<tbody>{["crimes", "c_furto", "c_roubo", "c_veiculo", "c_agressao"].map(linha)}</tbody></table>
            <p className="nota">Taxas por ano para cada mil moradores.</p>
          </>
        )}
        <Mensal valores={b.mensal} meses={meta.meses} />
        {variacao !== null && <p>De {mesesComparados(meta)}, os crimes {variacao > 0 ? "subiram" : variacao < 0 ? "caíram" : "ficaram iguais"}{variacao !== 0 && ` ${Math.abs(variacao)}%`} de {meta.comparacao.de} para {meta.comparacao.para}.</p>}
        <p className="subsecao">Horário das ocorrências</p>
        <Periodos b={b} />
      </section>

      <section>
        <Titulo className="secao">Alagamento e risco</Titulo>
        <p className="nota">Moradias e bueiros são do Censo 2022. As manchas de inundação vêm do relevo e não têm período.</p>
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
        <Titulo className="secao">Renda e moradia</Titulo>
        <p className="nota">Censo 2022.</p>
        <table>{cabeca}<tbody>{["renda", "moradores_dom", "apartamentos", "vagos", "obras"].map(linha)}</tbody></table>
      </section>

      <section>
        <Titulo className="secao">Estrutura e serviços</Titulo>
        <p className="nota">Censo 2022.</p>
        <table>{cabeca}<tbody>{["arvores", "calcada", "rampa", "onibus", "esgoto", "escolas", "saude", "templos", "comercio"].map(linha)}</tbody></table>
      </section>
    </>
  );
}

function Linha({ k, v, r }: { k: string; v: number | null; r: number | null }) {
  const c = CAMADAS[k];
  return <tr><th scope="row" title={c.explica}>{c.nome}</th><td><Num>{mostra(k, v)}</Num></td><td><Num>{mostra(k, r)}</Num></td></tr>;
}
