// Regras de simbologia do mapa: o que vale para qualquer dado novo.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { BASE, CAMADAS, DIVERGENTE, INUNDACAO, RISCO, TEMAS, ZERO, escala, formata, rampaDe } from "../lib/camadas.ts";
import type { AtlasData } from "../lib/types.ts";

const dados: AtlasData = JSON.parse(readFileSync(new URL("../public/data/atlas.json", import.meta.url), "utf8"));
const camadas = TEMAS.flatMap((t) => t.camadas);
const valores = (id: string) => Object.values(dados.bairros).map((b) => b[id] as number | null);

test("quantidade vai em círculos, e taxa vai em cor", () => {
  const contagens = ["populacao", "crimes_n", "inund_dom_n", "risco_setores", "escolas", "saude", "templos"];
  assert.deepEqual(camadas.filter((c) => escala(dados, c.id).circulos).map((c) => c.id), contagens);
});

test("a área do círculo é proporcional ao valor", () => {
  const { raio, marcas } = escala(dados, "populacao").circulos!;
  assert.ok(Math.abs(raio(20000) ** 2 / raio(5000) ** 2 - 4) < 1e-9);
  assert.equal(raio(0), 0);
  assert.ok(marcas.length >= 2);
});

test("toda cor do mapa está na legenda, e toda classe tem bairro", () => {
  for (const c of camadas.filter((c) => !c.conta)) {
    const e = escala(dados, c.id);
    const usadas = new Set(valores(c.id).map((v) => e.cor(v)).filter((x) => x !== null));
    assert.deepEqual([...usadas].sort(), e.classes.map((k) => k.cor).sort(), c.id);
    assert.equal(e.temVazio, valores(c.id).includes(null), c.id);
  }
});

test("as classes não se sobrepõem e cada valor cai na faixa do rótulo", () => {
  const numero = (s: string) => Number(s.replace(/[^\d,]/g, "").replace(",", "."));
  for (const c of camadas.filter((c) => !c.conta && !c.divergente)) {
    const e = escala(dados, c.id);
    const faixas = e.classes.map(({ cor, rotulo: r }) => {
      if (r === "nenhum") return { cor, de: 0, ate: 0 };
      if (r.startsWith("menos de")) return { cor, de: 0, ate: numero(r) - 0.01 };
      if (r.startsWith("até")) return { cor, de: 0.01, ate: numero(r) };
      if (r.endsWith("ou mais")) return { cor, de: numero(r), ate: Infinity };
      const [de, ate] = r.split(" a ").map(numero);
      return { cor, de, ate: ate ?? de };
    });
    faixas.slice(1).forEach((f, i) => assert.ok(f.de > faixas[i].ate, `${c.id}: ${e.classes[i].rotulo} | ${e.classes[i + 1].rotulo}`));
    for (const v of valores(c.id)) {
      if (v === null) continue;
      const visto = formata(v, c.formato).startsWith("menos de") ? 0.1 : numero(formata(v, c.formato));
      const f = faixas.find((f) => f.cor === e.cor(v))!;
      assert.ok(visto >= f.de && visto <= f.ate, `${c.id}: ${v} fora de ${f.de} a ${f.ate}`);
    }
  }
});

test("queda e alta iguais ficam à mesma distância do centro", () => {
  const { cor, classes } = escala(dados, "crimes_var");
  const i = (v: number) => classes.findIndex((k) => k.cor === cor(v));
  for (const v of [0, 4, 5, 14, 15, 29, 30, 80]) assert.equal(i(v) - 3, 3 - i(-v), String(v));
});

test("os marcos separam classes", () => {
  for (const c of camadas) if (c.marco !== undefined) assert.notEqual(escala(dados, c.id).cor(c.marco), escala(dados, c.id).cor(c.marco - 0.1 * (c.formato === "pct" ? 1 : 10)), c.id);
});

/** Matiz (graus) e saturação (0 a 1) de uma cor. */
function matiz(cor: string) {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(cor.slice(i, i + 2), 16) / 255);
  const max = Math.max(r, g, b), d = max - Math.min(r, g, b);
  const h = d === 0 ? 0 : max === r ? ((g - b) / d + 6) % 6 : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return { h: h * 60, s: max === 0 ? 0 : d / max };
}

test("azul é só água e verde é só vegetação", () => {
  const fria = (cor: string) => { const { h, s } = matiz(cor); return s > 0.12 && h > 80 && h < 260; };
  for (const c of camadas) {
    const cores = c.divergente ? DIVERGENTE : rampaDe(CAMADAS[c.id]);
    if (c.id === "arvores") assert.ok(cores.every((x) => Math.abs(matiz(x).h - 125) < 20));
    else assert.deepEqual(cores.filter(fria), [], c.id);
  }
  assert.ok([BASE, ZERO].every((x) => matiz(x).s === 0), "o fundo é neutro");
  assert.ok(INUNDACAO.every(([, , cor]) => Math.abs(matiz(cor).h - 222) < 20));
  assert.ok(!RISCO.some(([, , cor]) => fria(cor)));
});
