import type { Metadata } from "next";
import Link from "next/link";
import Ficha, { Destaques } from "@/components/Ficha";
import Num from "@/components/Num";
import { formata } from "@/lib/camadas";
import { atlas, resumo, riscos } from "@/lib/dados";
import { destaques } from "@/lib/destaques";

export const dynamicParams = false;

type Props = { params: Promise<{ slug: string }> };

export async function generateStaticParams() {
  return Object.keys((await atlas()).bairros).map((slug) => ({ slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const { bairros } = await atlas();
  const b = bairros[slug];
  const title = `${b.nome}, Sorocaba: população, renda e crimes`;
  const description = `${resumo(b)} Veja crimes e áreas inundáveis.`;
  return { title, description, alternates: { canonical: `/bairro/${slug}` }, openGraph: { title: `${b.nome}, Sorocaba`, description: resumo(b), siteName: "Atlas de Sorocaba", locale: "pt_BR", type: "article", url: `/bairro/${slug}` } };
}

export default async function Page({ params }: Props) {
  const { slug } = await params;
  const dados = await atlas();
  const b = dados.bairros[slug];
  return (
    <main className="pagina bairro">
      <p><Link href="/">Atlas de Sorocaba</Link></p>
      <div className="titulo"><h1>{b.nome}</h1><p><Num>{`${formata(b.populacao, "inteiro")} moradores`}</Num></p></div>
      <p>{resumo(b)}</p>
      <p className="acoes"><Link className="botao" href={`/?bairro=${slug}`}>Ver no mapa</Link></p>
      <Destaques b={b} itens={destaques(dados, slug)} meta={dados.meta} />
      <Ficha b={b} outro={dados.cidade} nomeOutro="Sorocaba" meta={dados.meta} riscos={(await riscos()).filter((r) => r.bairro === slug)} titulo="h2" />
      {!!b.vizinhos?.length && (
        <section>
          <h2 className="secao">Bairros vizinhos</h2>
          <ul className="vizinhos">{b.vizinhos.map((v) => <li key={v}><Link href={`/bairro/${v}`} prefetch={false}>{dados.bairros[v].nome}</Link></li>)}</ul>
        </section>
      )}
      <p className="nota rodape">Fontes: Censo 2022 (IBGE), Secretaria da Segurança Pública de São Paulo e Serviço Geológico do Brasil. O contorno do bairro é aproximado. Veja <Link href="/#calculos">como calculamos</Link> e os limites dos dados.</p>
    </main>
  );
}
