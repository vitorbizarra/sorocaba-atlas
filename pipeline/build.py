"""Gera os dados do atlas (public/data) a partir das fontes brutas.

uso: python pipeline/build.py <pasta_dos_dados_brutos>
As fontes e os links estão em pipeline/README.md.
"""
import difflib, json, re, sys, unicodedata, warnings
from collections import Counter, defaultdict
from pathlib import Path

import geopandas as gpd
import numpy as np
import pandas as pd
import shapely

warnings.filterwarnings("ignore")
RAW = Path(sys.argv[1])
OUT = Path(__file__).resolve().parent.parent / "public" / "data"
MUN = "3552205"
UTM = 31983


def acha(padrao):
    """Arquivo mais recente que casa com o padrão: o IBGE põe a data da revisão no nome."""
    achados = sorted(RAW.glob(padrao))
    if not achados:
        sys.exit(f"Falta {RAW / padrao}. Rode antes: python pipeline/baixa.py {RAW}")
    return achados[-1]


def norm(s):
    s = unicodedata.normalize("NFKD", str(s)).encode("ascii", "ignore").decode().upper()
    s = re.sub(r"[^A-Z0-9 ]", " ", s)
    s = re.sub(r"\b(JD|JARD|JDIM)\b", "JARDIM", s)
    s = re.sub(r"\b(PQ|PRQ|PARQ)\b", "PARQUE", s)
    s = re.sub(r"\b(VL)\b", "VILA", s)
    s = re.sub(r"\b(RES|RESID)\b", "RESIDENCIAL", s)
    s = re.sub(r"\b(CJ|CONJ)\b", "CONJUNTO", s)
    s = re.sub(r"\b(COND)\b", "CONDOMINIO", s)
    s = re.sub(r"\bSTA\b", "SANTA", re.sub(r"\bSTO\b", "SANTO", s))
    return re.sub(r"\s+", " ", s).strip()


def norm_rua(s):
    s = unicodedata.normalize("NFKD", s).encode("ascii", "ignore").decode().upper()
    return " ".join(re.sub(r"[^A-Z0-9 ]", " ", s).split())


# ---------------------------------------------------------------- setores
st = gpd.read_file(RAW / "sorocaba_setores.gpkg")[["CD_SETOR", "SITUACAO", "geometry"]].to_crs(UTM)
st["geometry"] = shapely.make_valid(st.geometry.values)

cn = pd.read_csv(acha("cnefe/3552205_SOROCABA.*"), sep=";", dtype=str,
                 usecols=["DSC_LOCALIDADE", "NOM_TIPO_SEGLOGR", "NOM_TITULO_SEGLOGR", "NOM_SEGLOGR", "NUM_ENDERECO", "COD_ESPECIE", "LATITUDE", "LONGITUDE"])
cn = gpd.GeoDataFrame(cn, geometry=gpd.points_from_xy(cn.LONGITUDE.astype(float), cn.LATITUDE.astype(float)), crs=4674).to_crs(UTM)
cn = cn.sjoin(st[["CD_SETOR", "geometry"]], predicate="within").drop(columns="index_right")
cn["loc"] = cn.DSC_LOCALIDADE.map(norm)

# Variantes do mesmo bairro: "X II", "X 2" -> "X" quando X também existe ou há mais de uma variante.
ALIAS = {
    "PARQUE VITORIA REGIA": "VITORIA REGIA", "LARANJEIRAS": "PARQUE DAS LARANJEIRAS",
    "VILA MINEIRAO": "MINEIRAO", "SAO MARCOS": "JARDIM SAO MARCOS", "JARDIM ITANGUA": "ITANGUA",
    "HABITETO": "CONJUNTO ANA PAULA ELEUTERIO", "VILA NOVA SOROCABA": "NOVA SOROCABA",
    "JARDIM ARVORE PILUNGO": "JARDIM ANDREA PILUNGO",  # erro do CNEFE; o cadastro da prefeitura diz Andrea
    "JARDIM IPANEMA VILLE": "IPANEMA VILLE", "CAGUACU": "CAGUASSU", "HABITETO ANA PAULA ELEUTERIO": "CONJUNTO ANA PAULA ELEUTERIO",
}
suf = re.compile(r" (I{1,3}|IV|V|VI|[1-9])$")
bases = Counter(suf.sub("", l) for l in set(cn["loc"]) if suf.search(l))
locs = set(cn["loc"])


def canon(l):
    b = suf.sub("", l)
    if b != l and (b in locs or bases[b] > 1):
        l = b
    return ALIAS.get(l, l)


cn["bairro"] = cn["loc"].map(canon)

# ------------------------------------------ loteamentos da prefeitura
# O cadastro grava o nome invertido ("BENTO SAO"), então a comparação ignora a ordem das palavras.
GENERICO = set("DE DO DA DOS DAS E DI JARDIM VILA VILLA PARQUE BAIRRO RESIDENCIAL CONDOMINIO CONJUNTO HABITACIONAL LOTEAMENTO NUCL HABIT".split())
NUMERAL = {"I", "II", "III", "IV", "V", "VI", "1", "2", "3", "4", "5"}


def chave(nome, numeral=False):
    return " ".join(sorted(t for t in nome.split() if t not in GENERICO and (numeral or t not in NUMERAL)))


lot = gpd.read_file(acha("lot/*.shp")).to_crs(UTM)
lot = lot.rename(columns={lot.columns[1]: "nome"}).dropna(subset=["nome"])[["nome", "geometry"]]
lot["geometry"] = shapely.make_valid(lot.geometry.values)
lot["nome"] = lot.nome.map(norm)
em_lote = cn[["geometry"]].sjoin(lot, predicate="within")
cn["lote"] = em_lote[~em_lote.index.duplicated()].nome.reindex(cn.index)

# ------------------------------------------ setor -> bairro (nome dos moradores + loteamento oficial)
res = cn[cn.COD_ESPECIE == "1"]
res = pd.concat([res, cn[~cn.CD_SETOR.isin(res.CD_SETOR)]])
share = res.groupby(["CD_SETOR", "bairro"]).size().rename("n").reset_index()
share["p"] = share.n / share.groupby("CD_SETOR").n.transform("sum")
cand = {s: dict(zip(g.bairro, g.p)) for s, g in share.groupby("CD_SETOR")}
pairs = st.sindex.query(st.geometry.buffer(1), predicate="intersects")
ids = st.CD_SETOR.values
neigh = defaultdict(set)
for a, b in zip(*pairs):
    if a != b:
        neigh[ids[a]].add(ids[b])
dom = {s: max(c, key=c.get) for s, c in cand.items()}

# parcela dos endereços do setor em loteamento com o nome de um bairro já reconhecido
por_chave = defaultdict(set)
for b in set(dom.values()):
    por_chave[chave(b)].add(b)
rl = res.assign(lb=res.lote.map(lambda x: next(iter(por_chave[chave(x)])) if isinstance(x, str) and len(por_chave.get(chave(x), ())) == 1 else None))
n_setor = rl.groupby("CD_SETOR").size()
oficial = defaultdict(dict)
for (s, b), n in rl.dropna(subset=["lb"]).groupby(["CD_SETOR", "lb"]).size().items():
    oficial[s][b] = n / n_setor[s]
comp = rl.dropna(subset=["lb"])
concorda = (comp.lb == comp.CD_SETOR.map(dom)).mean() * 100

for _ in range(3):
    novo = {}
    for s, c in cand.items():
        maior = max(c, key=c.get)
        if c[maior] > 0.5 and not any(n > 0.5 for b, n in oficial[s].items() if b != maior):
            novo[s] = maior  # a maioria dos moradores usa esse nome e a prefeitura não diz o contrário
            continue
        ao_lado = {dom.get(v) for v in neigh[s]}
        # o loteamento só vota em bairro citado no próprio setor ou vizinho: há muitos homônimos na cidade
        votos = {b: c.get(b, 0) + (oficial[s].get(b, 0) if b in c or b in ao_lado else 0) + (0.25 if b in ao_lado else 0)
                 for b in {*c, *(oficial[s].keys() & ao_lado)}}
        novo[s] = max(votos, key=lambda b: (round(votos[b], 6), c.get(b, 0), b))
    dom = novo
print(f"loteamentos x nome dos moradores: {concorda:.1f}% dos endereços concordam")

def recorte(path, key):
    """Linhas de Sorocaba de um arquivo nacional do IBGE, guardadas em cache/ porque o original demora a ler."""
    path = Path(path)
    c = RAW / "cache" / (path.name + ".csv")
    if not c.exists() or c.stat().st_mtime < path.stat().st_mtime:
        c.parent.mkdir(exist_ok=True)
        df = pd.concat(d[d[key].str.startswith(MUN)] for d in pd.read_csv(path, sep=";", dtype=str, encoding="latin1", chunksize=100_000))
        df.to_csv(c, sep=";", index=False, encoding="utf8")
    return pd.read_csv(c, sep=";", dtype=str, encoding="utf8")


basico = recorte(acha("ag/*_basico_BR*.zip"), "CD_SETOR").set_index("CD_SETOR")
pop_setor = pd.to_numeric(basico.v0001, errors="coerce").fillna(0)
st["pop"] = st.CD_SETOR.map(pop_setor).fillna(0)
st["bairro"] = st.CD_SETOR.map(dom)

geom = dict(zip(st.CD_SETOR, st.geometry))
SEM_MORADOR = {"AREA DE PRESERVACAO AMBIENTAL", "PARQUE NATURAL MUNICIPAL", "LINC"}
st.loc[st.bairro.isin(SEM_MORADOR), "bairro"] = None


def fill(df):
    """Setor sem bairro herda o vizinho com a maior fronteira em comum."""
    for _ in range(12):
        cur = dict(zip(df.CD_SETOR, df.bairro))
        miss = [s for s, b in cur.items() if not isinstance(b, str)]
        if not miss:
            break
        for s in miss:
            w = Counter()
            for v in neigh[s]:
                if isinstance(cur[v], str):
                    w[cur[v]] += geom[s].buffer(1).intersection(geom[v]).area
            citados = {b: x for b, x in w.items() if b in cand.get(s, {})}
            if citados:  # vizinho que também aparece nos endereços do setor
                w = Counter(citados)
            if w:
                df.loc[df.CD_SETOR == s, "bairro"] = w.most_common(1)[0][0]
    return df


st = fill(st)
MIN_POP = 400  # abaixo disso o bairro é somado ao vizinho
MIN_POP_TAXA = 1000  # abaixo disso a taxa de crimes por morador não é comparável e fica sem valor
for _ in range(6):
    t = st.groupby("bairro")["pop"].sum()
    small = t[t < MIN_POP].index
    if not len(small):
        break
    b = small[0]
    for b in small:
        m = st.bairro == b
        st.loc[m, "bairro"] = None
    st = fill(st)

def fragmentos(df):
    """Pedaços pequenos e distantes do corpo principal são homônimos ou erro de cadastro."""
    cur, pop, soltos = dict(zip(df.CD_SETOR, df.bairro)), dict(zip(df.CD_SETOR, df["pop"])), []
    for b, grp in df.groupby("bairro"):
        falta, comps = set(grp.CD_SETOR), []
        while falta:
            pilha, comp = [falta.pop()], set()
            while pilha:
                s = pilha.pop()
                comp.add(s)
                viz = {v for v in neigh[s] if v in falta}
                falta -= viz
                pilha += viz
            comps.append(comp)
        comps.sort(key=lambda k: sum(pop[s] for s in k), reverse=True)
        corpo = shapely.union_all([geom[s] for s in comps[0]])
        for k in comps[1:]:
            if shapely.union_all([geom[s] for s in k]).distance(corpo) > 400:
                soltos += k
    return soltos


soltos = fragmentos(st)
em_solto = st.CD_SETOR.isin(soltos)
print(f"setores em fragmentos distantes: {len(soltos)}, {int(st[em_solto]['pop'].sum())} moradores")
st.loc[em_solto, "bairro"] = None
# o fragmento vira bairro próprio quando a prefeitura tem um loteamento com nome para ele
nome_lote = {}
for s, g_ in res[res.CD_SETOR.isin(soltos)].groupby("CD_SETOR"):
    v = g_.lote.map(lambda x: chave(x) if isinstance(x, str) else None).value_counts()
    if len(v) and v.iloc[0] > len(g_) * 0.5 and v.index[0] and v.index[0] not in por_chave:
        nome_lote[s] = v.index[0]
cnefe_por_chave = {chave(l): l for l in sorted(locs, key=lambda l: (-len(l), l))}
for k in sorted(set(nome_lote.values())):
    m = st.CD_SETOR.isin([s for s, x in nome_lote.items() if x == k])
    if st[m]["pop"].sum() >= MIN_POP and k in cnefe_por_chave:
        st.loc[m, "bairro"] = canon(cnefe_por_chave[k])
        print("  novo bairro pelo loteamento:", cnefe_por_chave[k], int(st[m]["pop"].sum()))
st = fill(st)
for b in st.groupby("bairro")["pop"].sum().loc[lambda t: t < MIN_POP].index:
    st.loc[st.bairro == b, "bairro"] = None
st = fill(st)
assert st.bairro.notna().all()
s2b = dict(zip(st.CD_SETOR, st.bairro))
cn["b"] = cn.CD_SETOR.map(s2b)

# ---------------------------------------------------------------- nomes com acento
words = defaultdict(Counter)
osm = json.load(open(RAW / "osm_places.json", encoding="utf8"))["elements"]
acha("ssp/*.csv")
crime_files = sorted(RAW.glob("ssp/*.csv"))
cr = []
for f in crime_files:
    d = pd.read_csv(f, dtype=str)
    d.columns = [c.replace("CIRCUNCRIÇÃO", "CIRCUNSCRICAO") for c in d.columns]
    cr.append(d)
cr = pd.concat(cr, ignore_index=True)
for n, w in [(e["tags"].get("name", ""), 5) for e in osm] + [(x, 1) for x in cr.BAIRRO.dropna()]:
    for tok in re.findall(r"[^\W\d_]+", n):
        k = norm(tok)
        if len(k) > 1 and k != "".join(tok.upper().split()) or tok.upper() != tok:
            words[k][tok.lower()] += w
FIX = {norm(w): w for w in """caguaçu sabiá húngares américa andré araucárias abaeté angélica barão bárbara betânia brasilândia cecília
emília esperança espírito eugênia gonçalves guaíba guarujá independência itanguá jatobá leão leocádia magnólia mineirão união vitória régia
antônia antão astúrias atílio califórnia carandá chácara chácaras corações éden eleutério haro hortência itapuã joão júlio lúcia olímpia
capitão pássaros refúgio rosália santo são topázio três além""".split()}
FIX["CAGUASSU"] = "caguaçu"
LOW = {"DE", "DO", "DA", "DOS", "DAS", "E", "DI"}


def pretty(n):
    out = []
    for i, t in enumerate(n.split()):
        w = FIX.get(t) or (words[t].most_common(1)[0][0] if words[t] else t.lower())
        if re.fullmatch(r"I{1,3}|IV|VI?|[A-Z]", t):
            w = t
        elif not (t in LOW and i):
            w = w[0].upper() + w[1:]
        out.append(w)
    return " ".join(out)


# grafia dos nomes de rua: a forma mais comum nos boletins, com acento se ele aparece em pelo menos 1 de cada 5
rua_words = defaultdict(Counter)
for n, q in cr.LOGRADOURO.dropna().value_counts().items():
    for tok in re.findall(r"[^\W\d_]+", n):
        rua_words[norm(tok)][tok.lower()] += q


def pretty_rua(n):
    out = []
    for i, t in enumerate(n.split()):
        f = rua_words.get(t)
        w = t.lower()
        if f:
            com = [(q, x) for x, q in f.items() if norm(x) != x.upper()]
            if com and max(com)[0] >= 0.2 * sum(f.values()):
                w = max(com)[1]
        w = FIX.get(t, w)
        out.append(t if re.fullmatch(r"I{1,3}|IV|VI{0,3}|IX|XI{0,3}|XV|XXIII|[A-Z]", t) and t != "E" else w if t in LOW and i else w[0].upper() + w[1:])
    return " ".join(out)


# ---------------------------------------------------------------- Censo por bairro
def agg(path, cols, key):
    df = recorte(path, key)[[key] + cols].set_index(key)
    return df.apply(lambda s: pd.to_numeric(s.str.replace(",", "."), errors="coerce"))


demo_cols = [f"V0{i}" for i in range(1006, 1042)]
parts = [
    agg(acha("ag/*_demografia_BR*.zip"), demo_cols, "CD_setor"),
    agg(acha("ag/*_alfabetizacao_BR*.zip"), ["V00900", "V00901"], "CD_setor"),
    agg(acha("ag/*_domicilio1_BR*.zip"), ["V00001", "V00047", "V00048", "V00049"], "setor"),
    agg(acha("ag/*_domicilio2_BR*.zip"), ["V00111", "V00309", "V00310", "V00397", "V00398"], "setor"),
    agg(acha("ent/*_domic*_BR*.zip"),
        ["V05006", "V05007", "V05009", "V05010", "V05015", "V05016", "V05021", "V05022", "V05027", "V05028", "V05030", "V05031", "V05032", "V05033"], "CD_setor"),
    agg(acha("renda/*_renda_responsavel_BR*"), ["V06001", "V06004"], "CD_SETOR"),
    basico[["v0001", "v0002", "v0003", "v0007", "v0008", "v0009"]].apply(pd.to_numeric, errors="coerce"),
]
c = pd.concat([p[~p.index.duplicated()] for p in parts], axis=1).reindex(st.CD_SETOR)
c["renda_x"] = c.V06004 * c.V06001
c["renda_w"] = c.V06001.where(c.V06004.notna())
c["b"] = c.index.map(s2b)
g = c.groupby("b").sum(min_count=1)


def pct(a, *rest):
    return (a / sum([a, *rest]) * 100).replace([np.inf, -np.inf], np.nan)


polys = st.dissolve("bairro")[["geometry"]]
area = polys.area / 1e6
M = pd.DataFrame(index=polys.index)
M["populacao"] = g.v0001
M["densidade"] = g.v0001 / area
M["moradores_dom"] = g.V01006 / g.V00001
M["pct_mulheres"] = pct(g.V01008, g.V01007)
age = lambda *k: sum(g[f"V0{i}"] for i in k)
tot_age = age(*range(1031, 1042))
M["criancas"] = age(1031, 1032, 1033) / tot_age * 100
M["idosos"] = age(1040, 1041) / tot_age * 100
M["envelhecimento"] = age(1040, 1041) / age(1031, 1032, 1033) * 100
# idade mediana estimada por interpolação dentro da faixa
edges = [0, 5, 10, 15, 20, 25, 30, 40, 50, 60, 70, 95]


def median_age(r):
    v = [r[f"V0{i}"] for i in range(1031, 1042)]
    if any(pd.isna(v)) or sum(v) == 0:
        return np.nan
    h, acc = sum(v) / 2, 0
    for i, x in enumerate(v):
        if acc + x >= h:
            return edges[i] + (h - acc) / x * (edges[i + 1] - edges[i])
        acc += x


M["idade_mediana"] = g.apply(median_age, axis=1)
M["renda"] = g.renda_x / g.renda_w
M["alfabetizacao"] = pct(g.V00900, g.V00901)
M["apartamentos"] = g.V00049 / g.V00001 * 100
M["vagos"] = g.v0009 / g.v0003 * 100
M["esgoto"] = (g.V00309.fillna(0) + g.V00310.fillna(0)) / g.V00001 * 100
M["bueiro"] = pct(g.V05009, g.V05010)
M["calcada"] = pct(g.V05021, g.V05022)
M["rampa"] = pct(g.V05027, g.V05028)
M["onibus"] = pct(g.V05015, g.V05016)
M["arvores"] = pct(g.V05031.fillna(0) + g.V05032.fillna(0) + g.V05033.fillna(0), g.V05030)

# ---------------------------------------------------------------- estabelecimentos (CNEFE)
esp = pd.crosstab(cn.b, cn.COD_ESPECIE).reindex(M.index).fillna(0)
M["escolas"] = esp["4"]
M["saude"] = esp["5"]
M["templos"] = esp["8"]
M["comercio"] = esp["6"] / M.populacao * 1000
M["obras"] = esp["7"] / (esp["1"] + esp["7"]) * 100

# ---------------------------------------------------------------- inundação e risco (SGB/IPT)
city = shapely.union_all(st.geometry.values)
fl = gpd.read_file(RAW / "sgb/inundacao.geojson").to_crs(UTM)
fl["geometry"] = shapely.make_valid(fl.geometry.values)
fl = fl[fl.intersects(city)]
flood = {k: shapely.union_all(fl[fl.classe == k].geometry.values).intersection(city) for k in ("Alta", "Média", "Baixa")}
flood["Média"] = flood["Média"].difference(flood["Alta"])
am = shapely.union_all([flood["Alta"], flood["Média"]])
shapely.prepare(am)
M["inund_area"] = polys.intersection(am).area / polys.area * 100
dom_pts = cn[cn.COD_ESPECIE == "1"].copy()
xy = shapely.get_coordinates(dom_pts.geometry.values)
dom_pts["am"] = shapely.contains_xy(am, xy[:, 0], xy[:, 1])
M["inund_dom"] = dom_pts.groupby("b").am.mean().reindex(M.index) * 100
M["inund_dom_n"] = dom_pts.groupby("b").am.sum().reindex(M.index)
rk = gpd.read_file(RAW / "sgb/risco.geojson").to_crs(UTM)
rk["geometry"] = shapely.make_valid(rk.geometry.values)
rk = rk[rk.municipio.str.startswith("SOROCABA")]
rk_b = rk[["num_setor", "geometry"]].overlay(polys.reset_index()[["bairro", "geometry"]], how="intersection")
rk_b = rk_b.assign(a=rk_b.area).sort_values("a", ascending=False).drop_duplicates("num_setor")
rk = rk.merge(rk_b[["num_setor", "bairro"]], on="num_setor", how="left")
M["risco_setores"] = rk.groupby("bairro").size().reindex(M.index).fillna(0)

# ---------------------------------------------------------------- crimes (SSP-SP)
cr = cr[cr.NOME_MUNICIPIO_CIRCUNSCRICAO == "SOROCABA"].drop_duplicates().reset_index(drop=True)
CAT = {
    "FURTO - OUTROS": "furto", "FURTO DE CARGA": "furto",
    "ROUBO - OUTROS": "roubo", "ROUBO DE CARGA": "roubo", "EXTORSÃO MEDIANTE SEQUESTRO": "roubo",
    "FURTO DE VEÍCULO": "veiculo", "ROUBO DE VEÍCULO": "veiculo",
    "LESÃO CORPORAL DOLOSA": "agressao",
    "HOMICÍDIO DOLOSO": "vida", "TENTATIVA DE HOMICÍDIO": "vida", "LATROCÍNIO": "vida", "LESÃO CORPORAL SEGUIDA DE MORTE": "vida",
    "LESÃO CORPORAL CULPOSA POR ACIDENTE DE TRÂNSITO": "transito", "HOMICÍDIO CULPOSO POR ACIDENTE DE TRÂNSITO": "transito",
    "HOMICÍDIO DOLOSO POR ACIDENTE DE TRÂNSITO": "transito",
    "TRÁFICO DE ENTORPECENTES": "drogas", "PORTE DE ENTORPECENTES": "drogas", "APREENSÃO DE ENTORPECENTES": "drogas", "PORTE DE ARMA": "drogas",
}
SEXUAL = {"ESTUPRO", "ESTUPRO DE VULNERÁVEL"}
sexual_n = int(cr.NATUREZA_APURADA.isin(SEXUAL).sum())  # só total da cidade: a SSP oculta o local para proteger as vítimas
cr = cr[~cr.NATUREZA_APURADA.isin(SEXUAL)].reset_index(drop=True)
cr["cat"] = cr.NATUREZA_APURADA.map(CAT)
lat, lon = (pd.to_numeric(cr[k], errors="coerce") for k in ("LATITUDE", "LONGITUDE"))
ok = lat.between(-23.7, -23.2) & lon.between(-47.7, -47.2)
# ponto genérico: o geocodificador joga endereços não encontrados no centro da cidade.
# Uma coordenada citada por boletins de muitos bairros diferentes não é um lugar real.
pt = lat.round(5).astype(str) + "," + lon.round(5).astype(str)
nb = cr[ok].assign(pt=pt[ok], nb=cr.BAIRRO.map(norm)).groupby("pt").nb.nunique()
generic = set(nb[nb >= 12].index)
print("pontos genéricos descartados:", {k: int((pt == k).sum()) for k in generic})
ok &= ~pt.isin(generic)
p = gpd.GeoDataFrame(cr[ok][[]], geometry=gpd.points_from_xy(lon[ok], lat[ok]), crs=4674).to_crs(UTM)
j = p.sjoin(polys.reset_index()[["bairro", "geometry"]], predicate="within")
cr["b"] = j[~j.index.duplicated()].bairro.reindex(cr.index)
by_coord = cr.b.notna()

# sem coordenada: usa o nome do bairro do boletim. Dicionário: localidades do CNEFE e loteamentos da prefeitura
name2b = cn.groupby("loc").b.agg(lambda s: s.value_counts().index[0]).to_dict()
lj = gpd.GeoDataFrame(lot[["nome"]], geometry=lot.representative_point(), crs=UTM).sjoin(polys.reset_index()[["bairro", "geometry"]], predicate="within")
for b in polys.index:
    name2b[b] = b
keys = list(name2b)
# "PARQUE RESIDENCIAL X" e "JARDIM GUAIBA I E II" também precisam chegar ao nome sem adornos
strip = lambda s: re.sub(r"^((JARDIM|VILA|PARQUE|BAIRRO|RESIDENCIAL|CONDOMINIO|CONJUNTO|HABITACIONAL|LOTEAMENTO) )+", "", re.sub(r" I E II$", "", s))
bare, bare_num = defaultdict(set), defaultdict(set)
for k, b in [*name2b.items(), *zip(lj.nome, lj.bairro)]:
    bare[chave(k)].add(b)
    bare_num[chave(k, True)].add(b)
cache = {}


def by_name(raw):
    if not isinstance(raw, str):
        return None
    n = norm(raw)
    if n not in cache:
        r = name2b.get(n) or name2b.get(canon(n)) or name2b.get(strip(n))
        for tab, k in ((bare_num, chave(n, True)), (bare, chave(re.sub(r" I E II$", "", n)))):
            if not r and k and len(tab.get(k, ())) == 1:
                r = next(iter(tab[k]))
        if not r:
            m = difflib.get_close_matches(n, keys, 1, 0.9)
            r = name2b[m[0]] if m else None
        cache[n] = r
    return cache[n]


cr.loc[~by_coord, "b"] = cr.loc[~by_coord, "BAIRRO"].map(by_name)
located = cr.b.notna()
print(f"crimes {len(cr)} | por coordenada {by_coord.mean():.1%} | por nome {(located & ~by_coord).mean():.1%} | sem bairro {(~located).mean():.1%}")
print("nomes sem par:", cr[~located].BAIRRO.map(norm).value_counts().head(25).to_dict())
# validação: onde há os dois, o nome aponta para o mesmo bairro (ou vizinho) que a coordenada?
chk = cr[by_coord].assign(nb=lambda d: d.BAIRRO.map(by_name)).dropna(subset=["nb"])
near = polys.buffer(300)
same = (chk.b == chk.nb)
adj = [near[a].intersects(polys.geometry[b]) for a, b in zip(chk.b, chk.nb)]
nome_igual, nome_vizinho = same.mean() * 100, np.mean(adj) * 100
print(f"nome x coordenada: igual {nome_igual:.1f}%, igual ou vizinho {nome_vizinho:.1f}%")

cr["ano"], cr["mes"] = cr.ANO_ESTATISTICA.astype(int), cr.MES_ESTATISTICA.astype(int)
MESES = sorted(set(zip(cr.ano, cr.mes)))
anos = len(MESES) / 12
cats = ["furto", "roubo", "veiculo", "agressao", "vida", "transito", "drogas"]
ct = pd.crosstab(cr.b, cr.cat).reindex(index=M.index, columns=cats).fillna(0)
# a taxa geral exclui trânsito (não é crime patrimonial/violento) e drogas/armas (mede ação policial)
crime = ct[["furto", "roubo", "veiculo", "agressao", "vida"]].sum(axis=1)
M["crimes"] = crime / anos / M.populacao * 1000
for k in cats:
    M[f"c_{k}"] = ct[k] / anos / M.populacao * 1000
M["crimes_n"] = crime
# compara os dois últimos anos usando só os meses que existem nos dois
ANO_B = MESES[-1][0]
ANO_A = ANO_B - 1
MESES_CMP = sorted({m for a, m in MESES if a == ANO_A} & {m for a, m in MESES if a == ANO_B})
cmp_ = cr[cr.ano.isin([ANO_A, ANO_B]) & cr.mes.isin(MESES_CMP) & cr.cat.isin(["furto", "roubo", "veiculo", "agressao", "vida"])]
y = pd.crosstab(cmp_.b, cmp_.ano).reindex(M.index).fillna(0)
M["crimes_var"] = ((y[ANO_B] / y[ANO_A] - 1) * 100).where(y[ANO_A] >= 50)
taxas = ["crimes"] + [f"c_{k}" for k in cats]
M.loc[M.populacao < MIN_POP_TAXA, taxas] = np.nan


def periodo(r):
    h = str(r.HORA_OCORRENCIA_BO)
    m = re.match(r"(?:\d{4}-\d\d-\d\d[ T])?(\d{1,2}):", h)
    if m:
        return int(m.group(1)) // 6
    try:
        return int(float(h) * 24) // 6 % 4
    except ValueError:
        return {"De madrugada": 0, "Pela manhã": 1, "A tarde": 2, "A noite": 3}.get(r.DESC_PERIODO)


cr["per"] = cr.apply(periodo, axis=1)

# ---------------------------------------------------------------- saída
r1 = lambda v, d=1: None if v is None or pd.isna(v) else (int(v) if d == 0 else round(float(v), d))
DEC = {"populacao": 0, "densidade": 0, "renda": 0, "escolas": 0, "saude": 0, "templos": 0, "inund_dom_n": 0, "risco_setores": 0, "crimes_n": 0, "envelhecimento": 0, "crimes_var": 0, "c_vida": 2, "c_roubo": 2}
slug = lambda b: b.lower().replace(" ", "-")


def detail(mask_c, gs, mask_cr):
    d = cr[mask_cr]
    top = d.NATUREZA_APURADA.value_counts()
    return {
        "homens": [r1(gs[f"V0{i}"], 0) for i in range(1009, 1020)],
        "mulheres": [r1(gs[f"V0{i}"], 0) for i in range(1020, 1031)],
        "tipos": {k: int((d.cat == k).sum()) for k in cats},
        "naturezas": [[k, int(v)] for k, v in top.head(5).items()],
        "mensal": [int(((d.ano == a) & (d.mes == m) & ~d.cat.isin(["transito", "drogas"]) & d.cat.notna()).sum()) for a, m in MESES],
        "periodos": [int((d.per == i).sum()) for i in range(4)],
    }


names = {b: pretty(b) for b in M.index}
bairros = {}
for b in M.index:
    bairros[slug(b)] = {"nome": names[b], **{k: r1(M.at[b, k], DEC.get(k, 1)) for k in M.columns}, **detail(None, g.loc[b], cr.b == b)}

G = c.drop(columns="b").sum()
ga = pd.DataFrame([G])
T = G.v0001
cc = cr.cat.value_counts()
ncr = int(cc[["furto", "roubo", "veiculo", "agressao", "vida"]].sum())
ages = [G[f"V0{i}"] for i in range(1031, 1042)]
cidade = {
    "nome": "Sorocaba", "populacao": int(T), "densidade": r1(T / area.sum(), 0), "moradores_dom": r1(G.V01006 / G.V00001),
    "pct_mulheres": r1(G.V01008 / (G.V01007 + G.V01008) * 100), "criancas": r1(sum(ages[:3]) / sum(ages) * 100), "idosos": r1(sum(ages[9:]) / sum(ages) * 100),
    "envelhecimento": r1(sum(ages[9:]) / sum(ages[:3]) * 100, 0), "idade_mediana": r1(median_age(G)), "renda": r1(G.renda_x / G.renda_w, 0),
    "alfabetizacao": r1(G.V00900 / (G.V00900 + G.V00901) * 100), "apartamentos": r1(G.V00049 / G.V00001 * 100), "vagos": r1(G.v0009 / G.v0003 * 100),
    "esgoto": r1((G.V00309 + G.V00310) / G.V00001 * 100), "bueiro": r1(G.V05009 / (G.V05009 + G.V05010) * 100), "calcada": r1(G.V05021 / (G.V05021 + G.V05022) * 100),
    "rampa": r1(G.V05027 / (G.V05027 + G.V05028) * 100), "onibus": r1(G.V05015 / (G.V05015 + G.V05016) * 100),
    "arvores": r1((G.V05031 + G.V05032 + G.V05033) / (G.V05030 + G.V05031 + G.V05032 + G.V05033) * 100),
    "escolas": int(esp["4"].sum()), "saude": int(esp["5"].sum()), "templos": int(esp["8"].sum()), "comercio": r1(esp["6"].sum() / T * 1000),
    "obras": r1(esp["7"].sum() / (esp["1"].sum() + esp["7"].sum()) * 100), "inund_area": r1(am.area / city.area * 100), "inund_dom": r1(dom_pts.am.mean() * 100),
    "inund_dom_n": int(dom_pts.am.sum()), "risco_setores": len(rk), "crimes": r1(ncr / anos / T * 1000), "crimes_n": ncr,
    **{f"c_{k}": r1(cc.get(k, 0) / anos / T * 1000, 2) for k in cats},
    "crimes_var": r1((lambda v: (v[ANO_B] / v[ANO_A] - 1) * 100)(cmp_.ano.value_counts()), 0),
    **detail(None, G, cr.index == cr.index), "crimes_sexuais_n": sexual_n,
}
meta = {"meses": [f"{a}-{m:02d}" for a, m in MESES], "localizados": r1(located.mean() * 100), "porCoordenada": r1(by_coord.mean() * 100), "minPop": MIN_POP,
        "minPopTaxa": MIN_POP_TAXA, "nomeIgual": r1(nome_igual, 0), "nomeVizinho": r1(nome_vizinho, 0), "loteamentos": r1(concorda, 0),
        "comparacao": {"de": ANO_A, "para": ANO_B, "meses": MESES_CMP}}

cov = shapely.coverage_simplify(shapely.set_precision(polys.geometry.values, 0.5), 12)
gj = gpd.GeoDataFrame({"id": [slug(b) for b in polys.index], "nome": [names[b] for b in polys.index]}, geometry=cov, crs=UTM)
lab = gpd.GeoDataFrame(gj[["id", "nome"]].assign(pop=M.populacao.values), geometry=[max(getattr(x, "geoms", [x]), key=lambda q: q.area).representative_point() for x in cov], crs=UTM)


def dump(gdf, name):
    p = OUT / name
    p.unlink(missing_ok=True)
    gdf.to_crs(4326).to_file(p, driver="GeoJSON", COORDINATE_PRECISION=5)


OUT.mkdir(parents=True, exist_ok=True)
dump(gj, "bairros.geojson")
dump(lab, "rotulos.geojson")
fo = gpd.GeoDataFrame({"classe": ["alta", "media"]}, geometry=[flood["Alta"].simplify(6), flood["Média"].simplify(6)], crs=UTM)
dump(fo, "inundacao.geojson")
clean = lambda s: re.sub(r"\s+", " ", re.sub(r"\(Fig[^)]*\)", "", str(s))).strip()
ro = gpd.GeoDataFrame({"id": rk.num_setor, "local": rk.local.map(clean), "tipo": rk.tipolo_g1, "grau": rk.grau_risco, "domicilios": rk.num_domi, "pessoas": rk.num_pess,
                       "descricao": rk.descricao.map(clean), "data": rk.data_setor.astype(str).str[:10], "bairro": rk.bairro.map(lambda b: slug(b) if isinstance(b, str) else None)}, geometry=rk.geometry, crs=UTM)
dump(ro, "risco.geojson")
# bairros vizinhos, do que divide a maior fronteira para o menor
perto = polys.buffer(10)
for b in M.index:
    f = perto[perto.intersects(perto[b]) & (perto.index != b)].intersection(perto[b]).area.sort_values(ascending=False)
    bairros[slug(b)]["vizinhos"] = [slug(v) for v in f[f > 1000].head(8).index]

# índice de ruas: [nome, [[bairro, primeiro ímpar, último ímpar, primeiro par, último par], ...]]
rua = cn[["NOM_TIPO_SEGLOGR", "NOM_TITULO_SEGLOGR", "NOM_SEGLOGR"]].fillna("").agg(" ".join, axis=1).map(norm_rua)
e = pd.DataFrame({"rua": rua, "b": cn.b, "num": pd.to_numeric(cn.NUM_ENDERECO, errors="coerce").fillna(0).astype(int)})
e = e[~e.rua.str.contains(r"SEM DENOMINACAO|PROJETADA") & (e.rua != "")]
ids_b = {slug(b): i for i, b in enumerate(M.index)}
ruas = []
for nome, g_ in e.groupby("rua"):
    trechos = []
    for b, h in g_.groupby("b"):
        if len(h) < 3 and len(h) < 0.2 * len(g_):
            continue  # um ou dois endereços soltos são erro de coordenada
        lados = [h.num[(h.num > 0) & (h.num % 2 == p)] for p in (1, 0)]
        # corta 2% de cada ponta: um número digitado errado esticaria a faixa por quilômetros
        faixa = [int(l.quantile(q, interpolation="nearest")) if len(l) else 0 for l in lados for q in (0.02, 0.98)]
        trechos.append((len(h), [ids_b[slug(b)], *faixa]))
    ruas.append([pretty_rua(nome), [t for _, t in sorted(trechos, key=lambda x: (-x[0], x[1][0]))]])
json.dump({"bairros": list(ids_b), "ruas": ruas}, open(OUT / "ruas.json", "w", encoding="utf8"), ensure_ascii=False, separators=(",", ":"))
print(len(ruas), "ruas;", (OUT / "ruas.json").stat().st_size // 1000, "KB")

json.dump({"meta": meta, "cidade": cidade, "bairros": bairros}, open(OUT / "atlas.json", "w", encoding="utf8"), ensure_ascii=False, separators=(",", ":"))

print(len(bairros), "bairros; pop", int(M.populacao.sum()), "de", int(T))
print({k: v for k, v in cidade.items() if not isinstance(v, (list, dict))})
print(M.describe().T[["count", "min", "50%", "max"]].round(1).to_string())
for k in ("crimes", "renda", "inund_dom", "densidade", "envelhecimento"):
    print(k, [(names[i], round(v, 1)) for i, v in M[k].sort_values(ascending=False).head(6).items()], "...", [(names[i], round(v, 1)) for i, v in M[k].sort_values().head(3).items()])
print("; ".join(sorted(names.values())))
