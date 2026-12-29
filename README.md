# Atlas de Sorocaba

Mapa interativo dos bairros de Sorocaba, feito com dados públicos: população, idade, gênero, renda, crimes, áreas inundáveis e estrutura urbana.

**Site:** https://sorocaba-atlas.vercel.app

## O que dá para fazer

- **Pintar o mapa** por um dos dados, em cinco temas: pessoas, crimes, alagamento, renda e moradia, e estrutura.
- **Buscar** por bairro ou por rua. Com o número ("Av. Itavuvu 1500"), a busca aponta o bairro daquele trecho.
- **Abrir um bairro** e compará-lo com a cidade ou com outro bairro.
- **Compartilhar.** O link guarda o dado e o bairro escolhidos, e cada bairro tem uma página própria em `/bairro/<nome>`.

## Rodar

Precisa de Node.js 22.18 ou mais novo.

```bash
npm install
npm run dev
```

Abra http://localhost:3000. Não há chave nem variável de ambiente para configurar.

| Comando | O que faz |
| --- | --- |
| `npm run dev` | Site em modo de desenvolvimento |
| `npm run build` e `npm start` | Versão de produção |
| `npm test` | Confere os dados gerados, a busca de ruas e os textos de data |
| `npm run typecheck` | Checagem de tipos |
| `npm run dados` | Baixa as fontes e recria `public/data` (precisa de Python) |

O GitHub roda os testes, o build e a checagem de tipos a cada envio para `main` ou `develop`.

## Como é feito

O site é estático: Next.js, React e MapLibre, com o mapa de fundo do OpenFreeMap. Não há banco de dados nem servidor próprio. A busca de ruas roda no navegador, e o endereço digitado não sai dele.

| Pasta | Conteúdo |
| --- | --- |
| `app/` | Página inicial, páginas de bairro, imagens de prévia e sitemap |
| `components/` | Mapa, painel, gráficos e tabelas |
| `lib/camadas.ts` | Nome, explicação e cores de cada dado do mapa |
| `lib/` | Escalas, busca de ruas, textos de período e leitura dos dados |
| `pipeline/` | Scripts em Python que baixam as fontes e geram os dados |
| `public/data/` | Dados gerados, que o site lê direto |
| `tests/` | Testes |

## Dados

| Tema | Fonte |
| --- | --- |
| População, renda, moradia e estrutura | [IBGE, Censo 2022](https://www.ibge.gov.br/estatisticas/sociais/populacao/22827-censo-demografico-2022.html) |
| Crimes | [Secretaria da Segurança Pública de São Paulo](https://www.ssp.sp.gov.br/estatistica/consultas) |
| Inundação e áreas de risco | [Serviço Geológico do Brasil](https://geoportal.sgb.gov.br) e IPT |
| Loteamentos | [Prefeitura de Sorocaba](https://planejamento.sorocaba.sp.gov.br/mapas-camadas-simples-consulta/) |
| Nomes de bairros e mapa de fundo | [OpenStreetMap](https://www.openstreetmap.org/copyright) |

A lista completa, o passo a passo da atualização e as decisões que mudam os números estão em [pipeline/README.md](pipeline/README.md).

### Limites

- **Os contornos dos bairros são aproximados.** O IBGE não publica bairros para Sorocaba. Eles foram montados com os endereços do Censo e os loteamentos da prefeitura.
- **Os crimes são só os registrados**, e o local é aproximado. Bairros com menos de 1.000 moradores ficam sem taxa por morador.
- **O mapa de inundação mostra a chance pelo relevo**, não onde já alagou. O texto para pedir esse histórico à prefeitura está em [docs/pedido-defesa-civil.md](docs/pedido-defesa-civil.md).
