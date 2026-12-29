"""Lê uma planilha SPDadosCriminais da SSP-SP e guarda só as linhas de Sorocaba, um CSV por aba.

uso: python pipeline/ssp_filtra.py SPDadosCriminais_2026.xlsx <pasta_de_saida>
Lê em fluxo porque a planilha aberta inteira não cabe na memória de um computador comum.
"""
import csv, html, re, sys, zipfile
from pathlib import Path

CIDADE = "SOROCABA"
CELULA = re.compile(rb'<c r="([A-Z]+)\d+"([^>]*?)(?:/>|>(.*?)</c>)', re.S)


def coluna(letras):
    n = 0
    for ch in letras:
        n = n * 26 + ch - 64
    return n - 1


def linha(xml, textos):
    d = {}
    for ref, attr, corpo in CELULA.findall(xml):
        if not corpo:
            continue
        v = re.search(rb"<v>(.*?)</v>", corpo, re.S)
        if v:
            v = v.group(1).decode("utf8")
            d[coluna(ref)] = textos[int(v)] if b't="s"' in attr else html.unescape(v)
        elif t := re.search(rb"<t[^>]*>(.*?)</t>", corpo, re.S):
            d[coluna(ref)] = html.unescape(t.group(1).decode("utf8"))
    return d


def filtra(origem, pasta):
    """Devolve {csv: linhas guardadas}. Abas sem a coluna NATUREZA_APURADA (dicionário, capa) são puladas."""
    origem, pasta, feitos = Path(origem), Path(pasta), {}
    with zipfile.ZipFile(origem) as z:
        bruto = z.read("xl/sharedStrings.xml").decode("utf8")
        textos = [html.unescape("".join(re.findall(r"<t[^>]*>(.*?)</t>", m.group(1) or "", re.S))) for m in re.finditer(r"<si>(.*?)</si>|<si/>", bruto, re.S)]
        del bruto
        marcas = [b"<v>%d</v>" % i for i, s in enumerate(textos) if s.strip().upper() == CIDADE]
        abas = sorted(n for n in z.namelist() if re.fullmatch(r"xl/worksheets/sheet\d+\.xml", n))
        for aba in abas:
            destino = pasta / f"{origem.stem}_{Path(aba).stem}.csv"
            parcial = destino.with_suffix(".part")
            cab, guardadas, resto = None, 0, b""
            with z.open(aba) as f, open(parcial, "w", newline="", encoding="utf8") as o:
                w = csv.writer(o)
                while bloco := f.read(1 << 23):
                    linhas = (resto + bloco).split(b"</row>")
                    resto = linhas.pop()
                    for r in linhas:
                        if cab is None:
                            d = linha(r, textos)
                            cab = [d.get(i, "") for i in range(max(d) + 1)] if d else None
                            if cab:
                                w.writerow(cab)
                        elif any(m in r for m in marcas):
                            d = linha(r, textos)
                            w.writerow([d.get(i, "") for i in range(len(cab))])
                            guardadas += 1
                    if cab and "NATUREZA_APURADA" not in cab:
                        break
            if cab and "NATUREZA_APURADA" in cab:
                parcial.replace(destino)
                feitos[destino.name] = guardadas
            else:
                parcial.unlink()
    return feitos


if __name__ == "__main__":
    print(filtra(sys.argv[1], sys.argv[2]))
