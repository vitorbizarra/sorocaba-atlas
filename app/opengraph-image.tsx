import { previa, TAMANHO } from "@/lib/previa";

export const alt = "Atlas de Sorocaba";
export const size = TAMANHO;
export const contentType = "image/png";

export default function Image() {
  return previa("Atlas de Sorocaba", "População, crimes, alagamento e renda em cada bairro");
}
