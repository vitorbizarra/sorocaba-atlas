<p align="center">
  <a href="https://sorocaba-atlas.vercel.app"><img src="docs/imagens/banner.webp" alt="Atlas de Sorocaba: população, renda, crimes e áreas inundáveis em cada um dos 219 bairros da cidade" width="100%"></a>
</p>

<p align="center"><b>Português</b> · <a href="README.en.md">English</a></p>

<p align="center">
  <a href="https://github.com/vitorbizarra/sorocaba-atlas/actions/workflows/testes.yml"><img src="https://github.com/vitorbizarra/sorocaba-atlas/actions/workflows/testes.yml/badge.svg" alt="Situação dos testes"></a>
</p>

Mapa interativo dos bairros de Sorocaba (SP), feito com dados públicos: população, idade, gênero, renda, crimes, áreas inundáveis e estrutura urbana.

**Abra o site: https://sorocaba-atlas.vercel.app**

![Página inicial, com o mapa pintado por densidade e a lista de bairros ao lado](docs/imagens/tela-inicio.webp)

**Nesta página:** [O que dá para fazer](#o-que-dá-para-fazer) · [Dados do mapa](#dados-do-mapa) · [A cidade em números](#a-cidade-em-números) · [Rodar](#rodar) · [Como é feito](#como-é-feito) · [Como os números são montados](#como-os-números-são-montados) · [Fontes](#fontes) · [Limites](#limites)

## O que dá para fazer

- **Pintar o mapa** por um dos 37 dados, em cinco temas.
- **Buscar** por bairro ou por rua. Com o número ("Av. Itavuvu 1500"), a busca mostra só os bairros daquele trecho.
- **Abrir um bairro** e compará-lo com a cidade ou com outro bairro.
- **Sobrepor** as manchas de inundação e as áreas de risco vistoriadas a qualquer dado.
- **Compartilhar.** O link guarda o dado e o bairro escolhidos, e cada bairro tem uma página própria, boa para imprimir.

| Abrir um bairro | Ver as áreas inundáveis |
| --- | --- |
| ![Parque Campolim aberto, com renda no mapa e a pirâmide etária no painel](docs/imagens/tela-bairro.webp) | ![Manchas de inundação e áreas de risco sobre o mapa](docs/imagens/tela-alagamento.webp) |
| **Comparar crimes por morador** | **Buscar um endereço** |
| ![Mapa de crimes por mil moradores](docs/imagens/tela-crimes.webp) | ![Busca por Av. Itavuvu 1500 com os bairros daquele trecho](docs/imagens/tela-busca.webp) |

Também funciona no celular:

<p align="center">
  <img src="docs/imagens/celular-mapa.webp" alt="Mapa da idade mediana no celular" width="280">
  &nbsp;&nbsp;
  <img src="docs/imagens/celular-bairro.webp" alt="Página do bairro Centro no celular" width="280">
</p>

### Links diretos

| Endereço | O que abre |
| --- | --- |
| [`/?camada=renda`](https://sorocaba-atlas.vercel.app/?camada=renda) | O mapa em um dado. Os códigos estão em [`lib/camadas.ts`](lib/camadas.ts) |
| [`/?camada=crimes&bairro=centro`](https://sorocaba-atlas.vercel.app/?camada=crimes&bairro=centro) | O mapa com um bairro aberto |
| [`/?camada=renda&ordem=menor`](https://sorocaba-atlas.vercel.app/?camada=renda&ordem=menor) | A lista do menor para o maior |
| [`/bairro/centro`](https://sorocaba-atlas.vercel.app/bairro/centro) | A página do bairro |
| [`/#calculos`](https://sorocaba-atlas.vercel.app/#calculos) | A explicação dos cálculos |

## Dados do mapa

![Seis mapas da cidade: densidade, idade mediana, renda, crimes, árvores e áreas inundáveis](docs/imagens/mapas.webp)

| Tema | Dados |
| --- | --- |
| **Pessoas** (8) | Densidade, população, idade mediana, crianças, idosos, idosos para cada 100 crianças, mulheres, alfabetização |
| **Crimes** (10) | Total, taxa por mil moradores, variação entre os dois últimos anos, furtos, roubos, veículos, agressões, crimes contra a vida, vítimas no trânsito, drogas e armas |
| **Alagamento** (5) | Moradias em área inundável (parcela e número), território inundável, áreas de risco, ruas com bueiro |
| **Renda e moradia** (5) | Renda média, moradores por domicílio, apartamentos, domicílios vagos, endereços em obra |
| **Estrutura** (9) | Árvores, calçada, rampa, ponto de ônibus, esgoto, escolas, locais de saúde, templos, comércio e serviços |

Taxas e médias pintam o bairro, em classes com quantidade parecida de bairros. Totais aparecem em círculos, para que um bairro grande não pareça ter mais só pela área. A hachura marca os bairros sem dado. Azul é sempre água e verde é sempre vegetação.

## A cidade em números

| | |
| --- | --- |
| Moradores (Censo 2022) | 723.682 |
| Bairros no atlas | 219 |
| Idade mediana | 36,1 anos |
| Renda média do responsável pelo domicílio | R$ 4.023 |
| Crimes por mil moradores, por ano (jan/2025 a out/2026) | 19,6 |
| Moradias em área inundável | 2.969 (1%) |

![Pirâmide etária, ocorrências por tipo e ocorrências por mês](docs/imagens/graficos.webp)

## Rodar

Precisa de Node.js 22.18 ou mais novo.

```bash
git clone https://github.com/vitorbizarra/sorocaba-atlas.git
cd sorocaba-atlas
npm install
npm run dev
```

Abra http://localhost:3000. Não há chave nem variável de ambiente para configurar, e os dados já vêm no repositório.

| Comando | O que faz |
| --- | --- |
| `npm run dev` | Site em modo de desenvolvimento |
| `npm run build` e `npm start` | Versão de produção |
| `npm test` | Confere os dados gerados, a busca de ruas, as cores do mapa e os textos de data |
| `npm run typecheck` | Checagem de tipos |
| `npm run dados` | Baixa as fontes e recria `public/data` (precisa de Python) |
| `npm run imagens` | Refaz as imagens deste README (precisa do Chrome e do site rodando) |

O GitHub roda os testes, o build e a checagem de tipos a cada envio para `main` ou `develop` e em cada pull request.

### Atualizar os dados

```bash
pip install -r pipeline/requirements.txt
npm run dados      # cerca de 750 MB na primeira vez; depois, só o que mudou
npm test
npm run build
npm start          # deixe rodando e, em outro terminal:
npm run imagens
```

Depois, confira os números escritos à mão nos dois READMEs.

## Como é feito

O site é estático: Next.js, React e MapLibre, com o mapa de fundo do OpenFreeMap. Não há banco de dados nem servidor próprio. A busca de ruas roda no navegador, e o endereço digitado não sai dele.

![Fontes públicas passam pelo pipeline em Python, viram seis arquivos em public/data e alimentam o site](docs/imagens/arquitetura.webp)

| Pasta | Conteúdo |
| --- | --- |
| `app/` | Página inicial, páginas de bairro, imagens de prévia e sitemap |
| `components/` | Mapa, painel, gráficos e tabelas |
| `lib/camadas.ts` | Nome, explicação e cores de cada dado do mapa |
| `lib/` | Escalas, busca de ruas, textos de período e leitura dos dados |
| `pipeline/` | Scripts em Python que baixam as fontes e geram os dados |
| `public/data/` | Dados gerados, que o site lê direto |
| `scripts/` | Cópia do worker do MapLibre e geração das imagens do README |
| `docs/` | Imagens e o pedido de dados à Defesa Civil |
| `tests/` | Testes |

Os arquivos de `public/data` podem ser usados em outros projetos:

| Arquivo | Conteúdo |
| --- | --- |
| `atlas.json` | Todos os indicadores, da cidade e de cada bairro |
| `bairros.geojson` e `rotulos.geojson` | Contornos dos bairros e pontos dos nomes |
| `inundacao.geojson` | Manchas de suscetibilidade alta e média |
| `risco.geojson` | Áreas de risco vistoriadas em campo |
| `ruas.json` | Ruas, com a faixa de números em cada bairro |

## Como os números são montados

### De qual bairro é cada setor do Censo

O IBGE não publica bairros para Sorocaba, então o atlas monta os seus a partir dos setores censitários.

```mermaid
flowchart TD
  A[Setor do Censo] --> B{"Mais da metade dos endereços cita o mesmo bairro?"}
  B -- sim --> C{"Mais da metade está em um loteamento com outro nome?"}
  C -- não --> D[Fica com o nome dos moradores]
  B -- não --> E["Soma os votos: moradores, loteamento e bônus de 0,25 para bairros vizinhos"]
  C -- sim --> E
  D --> F{"O bairro tem menos de 400 moradores?"}
  E --> F
  F -- sim --> G[É somado ao vizinho]
  F -- não --> H{"O setor está em um pedaço a mais de 400 m do corpo do bairro?"}
  G --> H
  H -- não --> I[Bairro final]
  H -- sim --> J["Vai para o vizinho, ou vira bairro próprio se o loteamento tiver nome"]
  J --> I
```

### De qual bairro é cada ocorrência

```mermaid
flowchart TD
  A[Boletim da SSP-SP] --> B{É estupro?}
  B -- sim --> C["Só no total da cidade: a SSP oculta o local"]
  B -- não --> D{"A coordenada é válida e fica em um bairro?"}
  D -- sim --> E["Bairro da coordenada<br>63,2% dos boletins"]
  D -- não --> F{"O nome do bairro escrito no boletim é reconhecido?"}
  F -- sim --> G["Bairro do nome<br>34,7% dos boletins"]
  F -- não --> H["Só no total da cidade<br>2,1% dos boletins"]
```

Uma coordenada citada por 12 ou mais bairros diferentes não é um lugar real: é o ponto padrão para endereços não encontrados, e por isso é ignorada. As porcentagens são de jan/2025 a out/2026.

### Taxa de crimes

> taxa = ocorrências ÷ meses do período × 12 ÷ moradores × 1.000

Entram furtos, roubos, veículos, agressões e crimes contra a vida. Vítimas no trânsito, drogas e armas aparecem à parte. As outras decisões estão em [pipeline/README.md](pipeline/README.md#decisões-que-mudam-os-números).

## Fontes

| Tema | Fonte |
| --- | --- |
| População, renda, moradia e estrutura | [IBGE, Censo 2022](https://www.ibge.gov.br/estatisticas/sociais/populacao/22827-censo-demografico-2022.html) |
| Crimes | [Secretaria da Segurança Pública de São Paulo](https://www.ssp.sp.gov.br/estatistica/consultas) |
| Inundação e áreas de risco | [Serviço Geológico do Brasil](https://geoportal.sgb.gov.br) e IPT |
| Loteamentos | [Prefeitura de Sorocaba](https://planejamento.sorocaba.sp.gov.br/mapas-camadas-simples-consulta/) |
| Nomes de bairros e mapa de fundo | [OpenStreetMap](https://www.openstreetmap.org/copyright), com [OpenFreeMap](https://openfreemap.org) no mapa de fundo |

A lista completa de arquivos está em [pipeline/README.md](pipeline/README.md).

## Limites

- **Os contornos dos bairros são aproximados.** Foram montados com os endereços do Censo e os loteamentos da prefeitura, e podem diferir do uso local.
- **Os crimes são só os registrados**, e o local é aproximado. Mais boletins pode significar mais crime ou mais denúncia. Bairros com menos de 1.000 moradores ficam sem taxa por morador.
- **O mapa de inundação mostra a chance pelo relevo**, não onde já alagou. O texto para pedir esse histórico à prefeitura está em [docs/pedido-defesa-civil.md](docs/pedido-defesa-civil.md).
- **Os dados do Censo são de 2022.** O bairro pode ter mudado desde então.

Em emergência, ligue 199 (Defesa Civil) ou 193 (Bombeiros).

## Contribuir

Achou um bairro com o nome ou o limite errado, ou um número estranho? [Abra uma issue](https://github.com/vitorbizarra/sorocaba-atlas/issues) com o link do bairro e o que deveria aparecer. Para mudar o código, rode `npm test`, `npm run build` e `npm run typecheck` antes de abrir o pull request.
