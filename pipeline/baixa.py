"""Baixa as fontes brutas do atlas. Pode ser repetido: só busca o que falta ou mudou de tamanho.

uso: python pipeline/baixa.py <pasta> [--confere] [--refaz]
  --confere  só mostra o que seria baixado, de onde e o tamanho
  --refaz    baixa tudo de novo
"""
import argparse, http.client, json, re, sys, time, urllib.parse, urllib.request, zipfile
from concurrent.futures import ThreadPoolExecutor
from datetime import date
from pathlib import Path

from ssp_filtra import filtra

MUN = "3552205"
CENSO = "https://ftp.ibge.gov.br/Censos/Censo_Demografico_2022/"
ENTORNO = CENSO + "Agregados_por_Setores_Censitarios_Caracteristicas_urbanisticas_do_entorno_dos_domicilios/Agregados_por_Setor_csv/"
CNEFE = "https://ftp.ibge.gov.br/Cadastro_Nacional_de_Enderecos_para_Fins_Estatisticos/Censo_Demografico_2022/Arquivos_CNEFE/CSV/Municipio/35_SP/3552205_SOROCABA.zip"
MALHA = "https://geoftp.ibge.gov.br/organizacao_do_territorio/malhas_territoriais/malhas_de_setores_censitarios__divisoes_intramunicipais/censo_2022/setores/shp/UF/SP_setores_CD2022.zip"
SSP = "https://www.ssp.sp.gov.br/assets/estatistica/transparencia/spDados/SPDadosCriminais_{}.xlsx"
PREFEITURA = "https://planejamento.sorocaba.sp.gov.br/mapas-camadas-simples-consulta/"
SGB = "https://geoportal.sgb.gov.br/server/rest/services/gestaoterritorial/{}/FeatureServer/0/query?" + urllib.parse.urlencode({
    "where": "1=1", "geometry": "-47.60,-23.60,-47.28,-23.34", "geometryType": "esriGeometryEnvelope", "inSR": 4326,
    "spatialRel": "esriSpatialRelIntersects", "outFields": "*", "outSR": 4326, "f": "geojson"})
OVERPASS = "https://overpass-api.de/api/interpreter?" + urllib.parse.urlencode({"data": f"""[out:json][timeout:50];
area["IBGE:GEOCODIGO"="{MUN}"]->.a;
(nwr["place"~"^(suburb|neighbourhood|quarter|borough)$"](area.a);
 relation["boundary"="administrative"]["admin_level"~"^(9|10|11)$"](area.a););
out tags center;"""})
# pasta, página com a lista de arquivos, nome do arquivo (o IBGE e a prefeitura põem a data no nome)
LISTAS = [
    *[("ag", CENSO + "Agregados_por_Setores_Censitarios/Agregados_por_Setor_csv/", rf"Agregados_por_setores_{n}_BR[^\"/]*\.zip")
      for n in ("basico", "demografia", "alfabetizacao", "caracteristicas_domicilio1", "caracteristicas_domicilio2")],
    ("renda", CENSO + "Agregados_por_Setores_Censitarios_Rendimento_do_Responsavel/", r"Agregados_por_setores_renda_responsavel_BR[^\"/]*csv\.zip"),
    ("ent", ENTORNO, r"Agregados_por_setores_entorno_domic[^\"/]*\.zip"),
    ("lot", PREFEITURA, r"Loteamentos[^\"/]*\.zip"),
]
PARTES, GRANDE = 4, 50_000_000


def abre(url, metodo="GET", **cab):
    return urllib.request.urlopen(urllib.request.Request(url, method=metodo, headers={"User-Agent": "Mozilla/5.0", **cab}), timeout=60)


def tenta(f, vezes=4):
    for i in range(vezes):
        try:
            return f()
        except (OSError, http.client.HTTPException):  # inclui conexão que cai no meio
            if i == vezes - 1:
                raise
            time.sleep(2 ** i)


def tamanho(url):
    """Bytes e se aceita baixar em partes; None quando o servidor não informa."""
    try:
        with tenta(lambda: abre(url, "HEAD")) as r:
            return int(r.headers["Content-Length"]) if r.headers["Content-Length"] else None, r.headers.get("Accept-Ranges") == "bytes"
    except urllib.error.HTTPError as e:
        if e.code == 404:
            raise
        return None, False


def acha(pagina, padrao):
    """Link mais recente da página que casa com o padrão."""
    with tenta(lambda: abre(pagina)) as r:
        links = re.findall(rf'href="([^"]*?{padrao})"', r.read().decode("utf8", "replace"))
    if not links:
        sys.exit(f"Nenhum arquivo casa com {padrao} em {pagina}. A página pode ter mudado.")

    def data(link):
        m = re.search(r"(\d{2})-(\d{2})-(\d{4})", link)
        return m.group(3) + m.group(2) + m.group(1) if m else (re.findall(r"\d{8}", link) or [""])[-1]
    return urllib.parse.urljoin(pagina, max(links, key=data))


def baixa(url, destino, total, partes):
    destino.parent.mkdir(parents=True, exist_ok=True)
    parcial = destino.with_name(destino.name + ".part")
    if total and partes and total > GRANDE:
        passo = -(-total // PARTES)

        def pedaco(i):
            a, b = i * passo, min(total, (i + 1) * passo) - 1
            with abre(url, Range=f"bytes={a}-{b}") as r:
                d = r.read()
            if len(d) != b - a + 1:
                raise OSError(f"pedaço incompleto de {destino.name}")
            return d
        with ThreadPoolExecutor(PARTES) as t:
            parcial.write_bytes(b"".join(t.map(lambda i: tenta(lambda: pedaco(i)), range(PARTES))))
    else:
        def tudo():
            with abre(url) as r:
                return r.read()
        parcial.write_bytes(tenta(tudo))
    if total and parcial.stat().st_size != total:
        raise OSError(f"{destino.name} veio incompleto")
    if destino.suffix in (".geojson", ".json"):
        d = json.loads(parcial.read_bytes())
        if not (d.get("features") or d.get("elements")):
            sys.exit(f"{url} respondeu sem dados")
    parcial.replace(destino)


def fontes():
    """(url, caminho relativo). Planilhas da SSP: ano atual e anterior, os dois que o atlas compara."""
    with ThreadPoolExecutor(4) as t:
        achados = list(t.map(lambda l: (l[0], acha(l[1], l[2])), LISTAS))
    for pasta, url in achados:
        yield url, f"{pasta}/{urllib.parse.unquote(url.rsplit('/', 1)[1])}"
    yield CNEFE, "cnefe/3552205_SOROCABA.zip"
    yield MALHA, "setores/SP_setores_CD2022.zip"
    hoje = date.today().year
    anos = [hoje - 1, hoje]
    try:
        tamanho(SSP.format(hoje))
    except urllib.error.HTTPError:  # em janeiro a planilha do ano ainda não existe
        anos = [hoje - 2, hoje - 1]
    for a in anos:
        yield SSP.format(a), f"ssp/SPDadosCriminais_{a}.xlsx"
    for nome in ("inundacao", "risco"):
        yield SGB.format(nome), f"sgb/{nome}.geojson"
    yield OVERPASS, "osm_places.json"


def prepara(raw, novos):
    """Recorta Sorocaba dos arquivos grandes e abre os pacotes que o build lê soltos."""
    gpkg = raw / "sorocaba_setores.gpkg"
    if "setores/SP_setores_CD2022.zip" in novos or not gpkg.exists():
        import geopandas as gpd
        gpd.read_file(f"zip://{(raw / 'setores/SP_setores_CD2022.zip').as_posix()}", where=f"CD_MUN='{MUN}'").to_file(gpkg)
    xlsx = sorted((raw / "ssp").glob("SPDadosCriminais_*.xlsx"))
    for x in xlsx:
        if f"ssp/{x.name}" in novos or not list(x.parent.glob(x.stem + "_*.csv")):
            for velho in x.parent.glob(x.stem + "_*.csv"):
                velho.unlink()
            print("SSP", filtra(x, x.parent))
    for z in (raw / "lot").glob("*.zip"):
        if f"lot/{z.name}" in novos or not list(z.parent.glob("*.shp")):
            zipfile.ZipFile(z).extractall(z.parent)


def main():
    p = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    p.add_argument("pasta", type=Path)
    p.add_argument("--confere", action="store_true")
    p.add_argument("--refaz", action="store_true")
    a = p.parse_args()
    lista = list(fontes())
    with ThreadPoolExecutor(4) as t:
        tamanhos = list(t.map(lambda f: tamanho(f[0]), lista))
    pedir = []
    for (url, rel), (total, partes) in zip(lista, tamanhos):
        d = a.pasta / rel
        em_dia = d.exists() and not a.refaz and (total is None or d.stat().st_size == total)
        print(f"{'em dia' if em_dia else 'baixar':7} {f'{total / 1e6:.1f} MB' if total else 'tamanho não informado':>22}  {rel}\n{'':32}{url[:150]}")
        if not em_dia:
            pedir.append((url, d, total, partes))
    if a.confere:
        return
    with ThreadPoolExecutor(3) as t:
        list(t.map(lambda x: baixa(*x), pedir))
    prepara(a.pasta, {d.relative_to(a.pasta).as_posix() for _, d, _, _ in pedir})
    print("Pronto. Agora rode: python pipeline/build.py", a.pasta)


if __name__ == "__main__":
    main()
