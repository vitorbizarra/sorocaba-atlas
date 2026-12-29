import { placa, TAMANHO } from "@/lib/placa";

export const alt = "Atlas de Sorocaba";
export const size = TAMANHO;
export const contentType = "image/png";

export default function Image() {
  return placa("Atlas de Sorocaba", ["População, crimes, alagamento e renda em cada bairro"]);
}
