"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import type { AtlasData, Risco } from "@/lib/types";
import { formata } from "@/lib/camadas";
import { destaques } from "@/lib/destaques";
import Ficha, { Destaques } from "./Ficha";
import Num from "./Num";

export default function Bairro({ dados, id, riscos, aoFechar }: { dados: AtlasData; id: string; riscos: Risco[]; aoFechar: () => void }) {
  const [com, setCom] = useState("");
  const b = dados.bairros[id];
  const outro = com ? dados.bairros[com] : dados.cidade;
  const opcoes = useMemo(() => Object.entries(dados.bairros).filter(([k]) => k !== id).sort((a, z) => a[1].nome.localeCompare(z[1].nome)), [dados, id]);
  const itens = useMemo(() => destaques(dados, id), [dados, id]);

  return (
    <article className="bairro">
      <button type="button" className="link" onClick={aoFechar}>Voltar à lista de bairros</button>
      <div className="titulo"><h2>{b.nome}</h2><p><Num>{`${formata(b.populacao, "inteiro")} moradores`}</Num></p></div>
      <Destaques b={b} itens={itens} meta={dados.meta} />
      <label className="comparar">Comparar com
        <select value={com} onChange={(e) => setCom(e.target.value)}>
          <option value="">Sorocaba inteira</option>
          {opcoes.map(([k, o]) => <option key={k} value={k}>{o.nome}</option>)}
        </select>
      </label>
      <Ficha b={b} outro={outro} nomeOutro={outro.nome} meta={dados.meta} riscos={riscos} />
      <p className="rodape"><Link href={`/bairro/${id}`} prefetch={false}>Página do bairro, para compartilhar ou imprimir</Link></p>
    </article>
  );
}
