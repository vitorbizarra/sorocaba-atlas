import assert from "node:assert/strict";
import { test } from "node:test";
import { CAMADAS } from "../lib/camadas.ts";
import { comPeriodo, mesesComparados, periodo, quando } from "../lib/periodo.ts";
import type { Meta } from "../lib/types.ts";

const meta = { meses: ["2026-01", "2026-12", "2027-02"], comparacao: { de: 2026, para: 2027, meses: [1, 2] } } as Meta;

test("os textos de data saem dos dados", () => {
  assert.equal(periodo(meta), "janeiro de 2026 a fevereiro de 2027");
  assert.equal(mesesComparados(meta), "janeiro a fevereiro");
  assert.equal(comPeriodo("{meses}, de {de} para {para}", meta), "Janeiro a fevereiro, de 2026 para 2027");
});

test("cada dado diz de quando é", () => {
  assert.equal(quando(CAMADAS.crimes, meta), "jan/2026 a fev/2027");
  assert.equal(quando(CAMADAS.crimes_var, meta), "janeiro a fevereiro, 2026 e 2027");
  assert.equal(quando(CAMADAS.renda, meta), "Censo 2022");
  assert.equal(quando(CAMADAS.bueiro, meta), "Censo 2022");
  assert.equal(quando(CAMADAS.risco_setores, meta), "vistoria de out/2023");
});

test("um mês só não vira intervalo", () => {
  assert.equal(mesesComparados({ ...meta, comparacao: { ...meta.comparacao, meses: [1] } }), "janeiro");
});
