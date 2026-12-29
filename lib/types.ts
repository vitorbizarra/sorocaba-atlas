export type Valores = { [chave: string]: number | null };

export type Lugar = Valores & {
  nome: string;
  homens: (number | null)[];
  mulheres: (number | null)[];
  tipos: Record<string, number>;
  naturezas: [string, number][];
  mensal: number[];
  periodos: number[];
  /** Só nos bairros: os que fazem fronteira, do maior contato para o menor. */
  vizinhos?: string[];
};

export type Meta = {
  meses: string[];
  localizados: number;
  porCoordenada: number;
  minPop: number;
  minPopTaxa: number;
  /** Boletins com coordenada e nome em que os dois apontam o mesmo bairro, ou o mesmo ou um vizinho. */
  nomeIgual: number;
  nomeVizinho: number;
  /** Endereços em que o nome usado pelos moradores bate com o loteamento da prefeitura, em %. */
  loteamentos: number;
  comparacao: { de: number; para: number; meses: number[] };
};

export type AtlasData = {
  meta: Meta;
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
