import { previa, TAMANHO } from "@/lib/previa";

export const alt = "Atlas de Sorocaba, com o mapa dos bairros da cidade";
export const size = TAMANHO;
export const contentType = "image/png";

export default function Image() {
  return previa({ titulo: "Atlas de Sorocaba", linha: "População, renda, crimes e áreas inundáveis em cada bairro", rodape: "Dados do IBGE, da SSP-SP e do SGB" });
}
