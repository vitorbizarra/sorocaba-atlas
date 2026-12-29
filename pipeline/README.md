# Como os dados são gerados

`build.py` lê as fontes brutas e escreve os cinco arquivos de `public/data`.

```bash
pip install geopandas pyogrio shapely pandas
python pipeline/ssp_filtra.py SPDadosCriminais_2025.xlsx sheet2 raw/ssp/s25a.csv   # uma vez por aba
python pipeline/build.py raw
```

## Fontes

| Pasta em `raw/` | Conteúdo | Origem |
| --- | --- | --- |
| `sorocaba_setores.gpkg` | Setores censitários de SP, só `CD_MUN = 3552205` | [IBGE, malha 2022](https://geoftp.ibge.gov.br/organizacao_do_territorio/malhas_territoriais/malhas_de_setores_censitarios__divisoes_intramunicipais/censo_2022/setores/) |
| `ag/` | Agregados por setor: básico, demografia, alfabetização, domicílio 1 e 2 | [IBGE, Censo 2022](https://ftp.ibge.gov.br/Censos/Censo_Demografico_2022/Agregados_por_Setores_Censitarios/Agregados_por_Setor_csv/) |
| `renda/` | Rendimento do responsável por setor | [IBGE](https://ftp.ibge.gov.br/Censos/Censo_Demografico_2022/Agregados_por_Setores_Censitarios_Rendimento_do_Responsavel/) |
| `ent/` | Entorno dos domicílios (árvores, calçada, bueiro) | [IBGE](https://ftp.ibge.gov.br/Censos/Censo_Demografico_2022/Agregados_por_Setores_Censitarios_Caracteristicas_urbanisticas_do_entorno_dos_domicilios/Agregados_por_Setor_csv/) |
| `cnefe/` | Cadastro de endereços, `3552205_SOROCABA.csv` | [IBGE, CNEFE](https://ftp.ibge.gov.br/Cadastro_Nacional_de_Enderecos_para_Fins_Estatisticos/Censo_Demografico_2022/Arquivos_CNEFE/CSV/Municipio/35_SP/) |
| `ssp/` | Boletins de Sorocaba, uma planilha CSV por aba | [SSP-SP](https://www.ssp.sp.gov.br/estatistica/consultas) |
| `sgb/` | `inundacao.geojson` e `risco.geojson` | [SGB, `gestaoterritorial/inundacao` e `gestaoterritorial/risco`](https://geoportal.sgb.gov.br/server/rest/services/gestaoterritorial) |
| `lot/` | Loteamentos (usados para reconhecer nomes nos boletins) | [Prefeitura de Sorocaba](https://planejamento.sorocaba.sp.gov.br/mapas-camadas-simples-consulta/) |
| `osm_places.json` | Nomes de bairros com acento | OpenStreetMap, via Overpass |

## Decisões que mudam os números

- **Limites de bairro.** O IBGE não publica bairros para Sorocaba. Cada setor recebe a localidade mais citada nos seus endereços. Variantes (Wanel Ville I a V) são unidas, fragmentos a mais de 400 m do corpo do bairro vão para o vizinho, e bairros com menos de 400 moradores são absorvidos.
- **Local do crime.** Vale a coordenada do boletim; sem ela, o nome do bairro. Coordenadas citadas por 12 ou mais bairros diferentes são o ponto padrão do geocodificador e são ignoradas.
- **Taxa de crimes.** Média anual por mil moradores. Soma furto, roubo, veículos, agressão e crimes contra a vida. Trânsito e drogas/armas ficam fora da soma. Bairros com menos de 1.000 moradores ficam sem taxa.
- **Período.** As datas dos textos do site saem dos próprios dados. A variação compara os dois últimos anos, só com os meses presentes em ambos.
- **Estupro.** A SSP oculta o local. O atlas mostra só o total da cidade.
- **Renda.** Média dos setores ponderada pelo número de responsáveis; é aproximada.
- **Inundação.** Suscetibilidade alta ou média da carta do IPT/SGB. Mede chance pelo relevo, não registros de alagamento.
