# Como os dados são gerados

```bash
pip install -r pipeline/requirements.txt
npm run dados   # baixa as fontes em pipeline/raw e recria public/data
npm test        # confere o resultado
```

São cerca de 750 MB na primeira vez. Depois, `baixa.py` só busca o que mudou de tamanho no servidor de origem, em geral as planilhas de crimes. Para ver o que seria baixado, rode `python pipeline/baixa.py pipeline/raw --confere`.

- `baixa.py` encontra e baixa as fontes, e recorta Sorocaba dos arquivos grandes.
- `ssp_filtra.py` tira das planilhas da SSP só as linhas de Sorocaba.
- `build.py` lê as fontes e escreve os seis arquivos de `public/data`.

## Fontes

| Pasta em `raw/` | Conteúdo | Origem |
| --- | --- | --- |
| `setores/` e `sorocaba_setores.gpkg` | Setores censitários de SP e o recorte de `CD_MUN = 3552205` | [IBGE, malha 2022](https://geoftp.ibge.gov.br/organizacao_do_territorio/malhas_territoriais/malhas_de_setores_censitarios__divisoes_intramunicipais/censo_2022/setores/) |
| `ag/` | Agregados por setor: básico, demografia, alfabetização, domicílio 1 e 2 | [IBGE, Censo 2022](https://ftp.ibge.gov.br/Censos/Censo_Demografico_2022/Agregados_por_Setores_Censitarios/Agregados_por_Setor_csv/) |
| `renda/` | Rendimento do responsável por setor | [IBGE](https://ftp.ibge.gov.br/Censos/Censo_Demografico_2022/Agregados_por_Setores_Censitarios_Rendimento_do_Responsavel/) |
| `ent/` | Entorno dos domicílios (árvores, calçada, bueiro) | [IBGE](https://ftp.ibge.gov.br/Censos/Censo_Demografico_2022/Agregados_por_Setores_Censitarios_Caracteristicas_urbanisticas_do_entorno_dos_domicilios/Agregados_por_Setor_csv/) |
| `cnefe/` | Cadastro de endereços: nomes de bairro, ruas e estabelecimentos | [IBGE, CNEFE](https://ftp.ibge.gov.br/Cadastro_Nacional_de_Enderecos_para_Fins_Estatisticos/Censo_Demografico_2022/Arquivos_CNEFE/CSV/Municipio/35_SP/) |
| `ssp/` | Planilhas de boletins do ano atual e do anterior, e um CSV de Sorocaba por aba | [SSP-SP](https://www.ssp.sp.gov.br/estatistica/consultas) |
| `sgb/` | `inundacao.geojson` e `risco.geojson` | [SGB, `gestaoterritorial/inundacao` e `gestaoterritorial/risco`](https://geoportal.sgb.gov.br/server/rest/services/gestaoterritorial) |
| `lot/` | Loteamentos, usados nos limites dos bairros e para reconhecer nomes nos boletins | [Prefeitura de Sorocaba](https://planejamento.sorocaba.sp.gov.br/mapas-camadas-simples-consulta/) |
| `osm_places.json` | Nomes de bairros com acento | OpenStreetMap, via Overpass |

## Decisões que mudam os números

- **Limites de bairro.** O IBGE não publica bairros para Sorocaba. Cada setor recebe a localidade citada pela maioria dos seus endereços. Sem maioria, ou quando mais da metade dos endereços está em um loteamento da prefeitura com outro nome, somam-se os dois votos e um bônus de 0,25 para bairros vizinhos. Variantes (Wanel Ville I a V) são unidas. Fragmentos a mais de 400 m do corpo do bairro vão para o vizinho, ou viram bairro próprio quando há loteamento com nome para eles. Bairros com menos de 400 moradores são absorvidos.
- **Busca por rua.** `ruas.json` guarda a faixa de números de cada rua em cada bairro, separando pares e ímpares e cortando 2% de cada ponta. A busca roda no navegador; o endereço digitado não sai dele.
- **Local do crime.** Vale a coordenada do boletim; sem ela, o nome do bairro. Coordenadas citadas por 12 ou mais bairros diferentes são o ponto padrão do geocodificador e são ignoradas.
- **Taxa de crimes.** Média anual por mil moradores. Soma furto, roubo, veículos, agressão e crimes contra a vida. Trânsito e drogas/armas ficam fora da soma. Bairros com menos de 1.000 moradores ficam sem taxa.
- **Período.** As datas dos textos do site saem dos próprios dados. A variação compara os dois últimos anos, só com os meses presentes em ambos.
- **Estupro.** A SSP oculta o local. O atlas mostra só o total da cidade.
- **Renda.** Média dos setores ponderada pelo número de responsáveis; é aproximada.
- **Inundação.** Suscetibilidade alta ou média da carta do IPT/SGB. Mede chance pelo relevo, não registros de alagamento.
