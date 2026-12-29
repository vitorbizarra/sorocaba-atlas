export type Valores = { [chave: string]: number | null };

export type Lugar = Valores & {
  nome: string;
  homens: (number | null)[];
  mulheres: (number | null)[];
  tipos: Record<string, number>;
  naturezas: [string, number][];
  mensal: number[];
  periodos: number[];
};

export type AtlasData = {
  meta: { meses: string[]; localizados: number; porCoordenada: number; minPop: number };
  cidade: Lugar;
  bairros: Record<string, Lugar>;
};

export type Risco = {
  id: string;
  local: string;
  tipo: string;
  grau: string;
  domicilios: number;
  pessoas: number;
  descricao: string;
  data: string;
  bairro: string | null;
};
