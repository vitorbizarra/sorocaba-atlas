<p align="center">
  <a href="https://sorocaba-atlas.vercel.app"><img src="docs/imagens/banner-en.webp" alt="Atlas de Sorocaba: population, income, crime and flood-prone areas in the 219 neighborhoods of Sorocaba, Brazil" width="100%"></a>
</p>

<p align="center"><a href="README.md">Português</a> · <b>English</b></p>

<p align="center">
  <a href="https://github.com/vitorbizarra/sorocaba-atlas/actions/workflows/testes.yml"><img src="https://github.com/vitorbizarra/sorocaba-atlas/actions/workflows/testes.yml/badge.svg" alt="Test status"></a>
</p>

An interactive map of the neighborhoods of Sorocaba, a city in the state of São Paulo, Brazil. It is built on public data: population, age, gender, income, crime, flood-prone areas and urban infrastructure.

**Open the site: https://sorocaba-atlas.vercel.app** (the site itself is in Portuguese)

![Home page, with the map colored by density and the list of neighborhoods beside it](docs/imagens/tela-inicio.webp)

**On this page:** [What you can do](#what-you-can-do) · [Map data](#map-data) · [The city in numbers](#the-city-in-numbers) · [Run it](#run-it) · [How it is built](#how-it-is-built) · [How the numbers are made](#how-the-numbers-are-made) · [Sources](#sources) · [Limits](#limits)

## What you can do

- **Color the map** by any of 37 measures, in five themes.
- **Search** by neighborhood or street. With a house number ("Av. Itavuvu 1500"), the search shows only the neighborhoods on that stretch.
- **Open a neighborhood** and compare it with the city or with another neighborhood.
- **Overlay** flood-prone areas and surveyed hazard areas on any measure.
- **Share.** The link keeps the chosen measure and neighborhood, and each neighborhood has its own page, suitable for printing.

| Open a neighborhood | See flood-prone areas |
| --- | --- |
| ![Parque Campolim open, with income on the map and the age pyramid in the panel](docs/imagens/tela-bairro.webp) | ![Flood-prone and hazard areas on the map](docs/imagens/tela-alagamento.webp) |
| **Compare crime per resident** | **Search for an address** |
| ![Map of crimes per 1,000 residents](docs/imagens/tela-crimes.webp) | ![Search for Av. Itavuvu 1500 with the neighborhoods on that stretch](docs/imagens/tela-busca.webp) |

It also works on phones:

<p align="center">
  <img src="docs/imagens/celular-mapa.webp" alt="Median age map on a phone" width="280">
  &nbsp;&nbsp;
  <img src="docs/imagens/celular-bairro.webp" alt="Page of the Centro neighborhood on a phone" width="280">
</p>

### Direct links

| Address | What it opens |
| --- | --- |
| [`/?camada=renda`](https://sorocaba-atlas.vercel.app/?camada=renda) | The map on one measure. The codes are in [`lib/camadas.ts`](lib/camadas.ts) |
| [`/?camada=crimes&bairro=centro`](https://sorocaba-atlas.vercel.app/?camada=crimes&bairro=centro) | The map with a neighborhood open |
| [`/?camada=renda&ordem=menor`](https://sorocaba-atlas.vercel.app/?camada=renda&ordem=menor) | The list from lowest to highest |
| [`/bairro/centro`](https://sorocaba-atlas.vercel.app/bairro/centro) | The neighborhood page |
| [`/#calculos`](https://sorocaba-atlas.vercel.app/#calculos) | How the numbers are calculated |

## Map data

![Six maps of the city: density, median age, income, crime, trees and flood-prone areas](docs/imagens/mapas-en.webp)

| Theme | Measures |
| --- | --- |
| **People** (8) | Density, population, median age, children, older adults, older adults per 100 children, women, literacy |
| **Crime** (10) | Total, rate per 1,000 residents, change between the last two years, thefts, robberies, vehicles, assaults, crimes against life, traffic victims, drugs and weapons |
| **Flooding** (5) | Homes in flood-prone areas (share and number), flood-prone land, hazard areas, streets with storm drains |
| **Income and housing** (5) | Average income, residents per household, apartments, vacant homes, addresses under construction |
| **Infrastructure** (9) | Trees, sidewalks, wheelchair ramps, bus stops, sewage, schools, health services, places of worship, shops and services |

Rates and averages color the whole neighborhood, in classes that hold a similar number of neighborhoods. Totals appear as circles, so a large neighborhood does not seem to have more just because of its area. Hatching marks neighborhoods without data. Blue is always water and green is always vegetation.

## The city in numbers

| | |
| --- | --- |
| Residents (2022 Census) | 723,682 |
| Neighborhoods in the atlas | 219 |
| Median age | 36.1 years |
| Average monthly income of the head of household | R$ 4,023 |
| Crimes per 1,000 residents, per year (Jan 2025 to Oct 2026) | 19.6 |
| Homes in flood-prone areas | 2,969 (1%) |

![Age pyramid, incidents by type and incidents per month](docs/imagens/graficos-en.webp)

## Run it

You need Node.js 22.18 or newer.

```bash
git clone https://github.com/vitorbizarra/sorocaba-atlas.git
cd sorocaba-atlas
npm install
npm run dev
```

Open http://localhost:3000. There are no keys or environment variables to set, and the data is already in the repository.

| Command | What it does |
| --- | --- |
| `npm run dev` | Site in development mode |
| `npm run build` and `npm start` | Production version |
| `npm test` | Checks the generated data, the street search, the map colors and the date texts |
| `npm run typecheck` | Type checking |
| `npm run dados` | Downloads the sources and rebuilds `public/data` (needs Python) |
| `npm run imagens` | Redraws the images in this README (needs Chrome and the site running) |

GitHub runs the tests, the build and the type check on every push to `main` or `develop` and on every pull request.

### Update the data

```bash
pip install -r pipeline/requirements.txt
npm run dados      # about 750 MB the first time; after that, only what changed
npm test
npm run build
npm start          # keep it running and, in another terminal:
npm run imagens
```

Then check the numbers written by hand in both READMEs.

## How it is built

The site is static: Next.js, React and MapLibre, with a basemap from OpenFreeMap. There is no database and no backend. The street search runs in the browser, and the address you type never leaves it.

![Public sources go through the Python pipeline, become six files in public/data and feed the site](docs/imagens/arquitetura-en.webp)

| Folder | Contents |
| --- | --- |
| `app/` | Home page, neighborhood pages, preview images and sitemap |
| `components/` | Map, panel, charts and tables |
| `lib/camadas.ts` | Name, explanation and colors of each measure |
| `lib/` | Scales, street search, period texts and data loading |
| `pipeline/` | Python scripts that download the sources and generate the data |
| `public/data/` | Generated data, read directly by the site |
| `scripts/` | MapLibre worker copy and README image generation |
| `docs/` | Images and the data request to the civil defense agency |
| `tests/` | Tests |

The files in `public/data` can be used in other projects:

| File | Contents |
| --- | --- |
| `atlas.json` | Every indicator, for the city and for each neighborhood |
| `bairros.geojson` and `rotulos.geojson` | Neighborhood outlines and label points |
| `inundacao.geojson` | Areas with high and medium flood susceptibility |
| `risco.geojson` | Hazard areas surveyed on site |
| `ruas.json` | Streets, with the range of house numbers in each neighborhood |

## How the numbers are made

### Which neighborhood each census tract belongs to

IBGE, the Brazilian statistics office, does not publish neighborhoods for Sorocaba, so the atlas builds its own from census tracts.

```mermaid
flowchart TD
  A[Census tract] --> B{"Do more than half of the addresses name the same neighborhood?"}
  B -- yes --> C{"Are more than half inside a subdivision with another name?"}
  C -- no --> D[Keeps the name residents use]
  B -- no --> E["Adds up the votes: residents, subdivision and a 0.25 bonus for adjacent neighborhoods"]
  C -- yes --> E
  D --> F{"Does the neighborhood have fewer than 400 residents?"}
  E --> F
  F -- yes --> G[Is merged into the one next to it]
  F -- no --> H{"Is the tract in a piece more than 400 m from the main body of the neighborhood?"}
  G --> H
  H -- no --> I[Final neighborhood]
  H -- yes --> J["Joins the one next to it, or becomes its own if the subdivision has a name"]
  J --> I
```

### Which neighborhood each incident belongs to

```mermaid
flowchart TD
  A[SSP-SP police report] --> B{Is it rape?}
  B -- yes --> C["City total only: SSP hides the location"]
  B -- no --> D{"Are the coordinates valid and inside a neighborhood?"}
  D -- yes --> E["Neighborhood from coordinates<br>63.2% of reports"]
  D -- no --> F{"Is the neighborhood name in the report recognized?"}
  F -- yes --> G["Neighborhood from name<br>34.7% of reports"]
  F -- no --> H["City total only<br>2.1% of reports"]
```

Coordinates cited by 12 or more different neighborhoods are not a real place. They are the default point for addresses that were not found, so they are ignored. The percentages cover Jan 2025 to Oct 2026.

### Crime rate

> rate = incidents ÷ months in the period × 12 ÷ residents × 1,000

It counts thefts, robberies, stolen vehicles, assaults and crimes against life. Traffic victims, drugs and weapons are shown separately. The other decisions are in [pipeline/README.md](pipeline/README.md#decisões-que-mudam-os-números) (in Portuguese).

## Sources

| Theme | Source |
| --- | --- |
| Population, income, housing and infrastructure | [IBGE, 2022 Census](https://www.ibge.gov.br/estatisticas/sociais/populacao/22827-censo-demografico-2022.html) |
| Crime | [São Paulo State Department of Public Security (SSP-SP)](https://www.ssp.sp.gov.br/estatistica/consultas) |
| Flooding and hazard areas | [Geological Survey of Brazil (SGB)](https://geoportal.sgb.gov.br) and IPT |
| Subdivisions | [Sorocaba City Hall](https://planejamento.sorocaba.sp.gov.br/mapas-camadas-simples-consulta/) |
| Neighborhood names and basemap | [OpenStreetMap](https://www.openstreetmap.org/copyright), with [OpenFreeMap](https://openfreemap.org) serving the basemap |

The full list of files is in [pipeline/README.md](pipeline/README.md) (in Portuguese).

## Limits

- **Neighborhood outlines are approximate.** They were built from census addresses and city subdivisions, and may differ from local usage.
- **Only reported crimes are counted**, and their location is approximate. More reports can mean more crime or more reporting. Neighborhoods with fewer than 1,000 residents have no rate per resident.
- **The flood map shows likelihood based on terrain**, not where flooding has already happened. The text for requesting that history from the city is in [docs/pedido-defesa-civil.md](docs/pedido-defesa-civil.md) (in Portuguese).
- **Census data is from 2022.** A neighborhood may have changed since then.

In an emergency in Brazil, call 199 (civil defense) or 193 (fire department).

## Contributing

Found a neighborhood with the wrong name or boundary, or a number that looks off? [Open an issue](https://github.com/vitorbizarra/sorocaba-atlas/issues) with the link to the neighborhood and what it should show. To change the code, run `npm test`, `npm run build` and `npm run typecheck` before opening a pull request.
