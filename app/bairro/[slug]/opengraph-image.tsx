import { notFound } from "next/navigation";
import { formata } from "@/lib/camadas";
import { atlas } from "@/lib/dados";
import { placa, TAMANHO } from "@/lib/placa";

export const alt = "Placa de rua com o nome e a população do bairro";
export const size = TAMANHO;
export const contentType = "image/png";

/** Desenhar as imagens é a parte lenta do build: na Vercel saem todas; localmente, só três, e o resto quando alguém pede. */
export async function generateStaticParams() {
  const ids = Object.keys((await atlas()).bairros);
  return (process.env.VERCEL ? ids : ids.slice(0, 3)).map((slug) => ({ slug }));
}

export default async function Image({ params }: { params: Promise<{ slug: string }> }) {
  const b = (await atlas()).bairros[(await params).slug];
  if (!b) notFound();
  return placa(b.nome, [`${formata(b.populacao, "inteiro")} moradores`, "Atlas de Sorocaba"]);
}
