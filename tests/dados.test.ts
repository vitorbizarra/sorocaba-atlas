// Confere os arquivos gerados em public/data. Rode depois de atualizar os dados.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { TEMAS } from "../lib/camadas.ts";
import type { Ruas } from "../lib/ruas.ts";
import type { AtlasData } from "../lib/types.ts";

const le = (nome: string) => JSON.parse(readFileSync(new URL(`../public/data/${nome}`, import.meta.url), "utf8"));
const { meta, cidade, bairros }: AtlasData = le("atlas.json");
const lista = Object.entries(bairros);
const soma = (v: (number | null)[]) => v.reduce<number>((s, x) => s + (x ?? 0), 0);

test("a população dos bairros soma a do Censo 2022", () => {
  assert.equal(cidade.populacao, 723682);
  assert.equal(soma(lista.map(([, b]) => b.populacao)), cidade.populacao);
});

test("todo bairro tem nome próprio e população mínima", () => {
  assert.ok(lista.length > 150, `só ${lista.length} bairros`);
  assert.equal(new Set(lista.map(([, b]) => b.nome)).size, lista.length);
  for (const [id, b] of lista) {
    assert.match(id, /^[a-z0-9-]+$/);
    assert.ok(b.nome.trim(), id);
    assert.ok((b.populacao ?? 0) >= meta.minPop, `${b.nome}: ${b.populacao} moradores`);
  }
});

test("mapa, rótulos e dados têm os mesmos bairros", () => {
  const ids = lista.map(([id]) => id).sort();
  for (const arquivo of ["bairros.geojson", "rotulos.geojson"]) {
    assert.deepEqual((le(arquivo) as GeoJSON.FeatureCollection).features.map((f) => f.properties!.id).sort(), ids, arquivo);
  }
});

test("toda camada do site existe nos dados e as porcentagens são válidas", () => {
  for (const c of TEMAS.flatMap((t) => t.camadas)) {
    const v = lista.map(([, b]) => b[c.id] as number | null | undefined);
    assert.ok(v.every((x) => x !== undefined), `falta ${c.id}`);
    assert.ok(v.some((x) => x !== null), `${c.id} está vazia`);
    if (c.formato === "pct") assert.ok(v.every((x) => x === null || (x! >= 0 && x! <= 100)), c.id);
  }
});

test("a taxa de crimes só some nos bairros pequenos", () => {
  for (const [, b] of lista) assert.equal(b.crimes === null, b.populacao! < meta.minPopTaxa, b.nome);
});

test("os totais de crimes fecham", () => {
  for (const [, b] of [...lista, ["cidade", cidade] as const]) {
    const { furto, roubo, veiculo, agressao, vida } = b.tipos;
    assert.equal(furto + roubo + veiculo + agressao + vida, b.crimes_n, b.nome);
    assert.equal(soma(b.mensal), b.crimes_n, b.nome);
    assert.equal(b.mensal.length, meta.meses.length, b.nome);
  }
  const nosBairros = soma(lista.map(([, b]) => b.crimes_n));
  assert.ok(nosBairros <= cidade.crimes_n! && nosBairros > cidade.crimes_n! * 0.9, `${nosBairros} de ${cidade.crimes_n}`);
});

test("os meses vêm em ordem e sem buraco", () => {
  const n = meta.meses.map((m) => { const [a, mes] = m.split("-").map(Number); return a * 12 + mes; });
  n.forEach((x, i) => i && assert.equal(x, n[i - 1] + 1, meta.meses[i]));
  assert.ok(meta.comparacao.meses.length > 0);
});

test("vizinhos e áreas de risco apontam para bairros que existem", () => {
  for (const [id, b] of lista) for (const v of b.vizinhos!) assert.ok(v !== id && bairros[v], `${id}: ${v}`);
  for (const f of (le("risco.geojson") as GeoJSON.FeatureCollection).features) {
    const b = f.properties!.bairro;
    assert.ok(b === null || bairros[b], b);
  }
});

test("o índice de ruas aponta para bairros que existem", () => {
  const r: Ruas = le("ruas.json");
  assert.ok(r.ruas.length > 4000);
  assert.deepEqual(r.bairros.filter((b) => !bairros[b]), []);
  for (const [nome, trechos] of r.ruas) {
    assert.ok(nome && trechos.length, nome);
    for (const t of trechos) assert.ok(r.bairros[t[0]] && t[1] <= t[2] && t[3] <= t[4], nome);
  }
});
