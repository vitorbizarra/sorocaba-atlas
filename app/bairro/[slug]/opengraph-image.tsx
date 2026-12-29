import { notFound } from "next/navigation";
import { formata } from "@/lib/camadas";
import { atlas } from "@/lib/dados";
import { previa, TAMANHO } from "@/lib/previa";

export const alt = "Nome e população do bairro, destacado no mapa de Sorocaba";
export const size = TAMANHO;
export const contentType = "image/png";

/** Desenhar as imagens é a parte lenta do build: na Vercel saem todas; localmente, só três, e o resto quando alguém pede. */
export async function generateStaticParams() {
  const ids = Object.keys((await atlas()).bairros);
  return (process.env.VERCEL ? ids : ids.slice(0, 3)).map((slug) => ({ slug }));
}

export default async function Image({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const b = (await atlas()).bairros[slug];
  if (!b) notFound();
  return previa({ titulo: b.nome, linha: `${formata(b.populacao, "inteiro")} moradores`, rodape: "Atlas de Sorocaba", bairro: slug });
}
