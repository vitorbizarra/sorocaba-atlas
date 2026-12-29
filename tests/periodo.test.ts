import assert from "node:assert/strict";
import { test } from "node:test";
import { comPeriodo, mesesComparados, periodo } from "../lib/periodo.ts";
import type { Meta } from "../lib/types.ts";

const meta = { meses: ["2026-01", "2026-12", "2027-02"], comparacao: { de: 2026, para: 2027, meses: [1, 2] } } as Meta;

test("os textos de data saem dos dados", () => {
  assert.equal(periodo(meta), "janeiro de 2026 a fevereiro de 2027");
  assert.equal(mesesComparados(meta), "janeiro a fevereiro");
  assert.equal(comPeriodo("{meses}, de {de} para {para}", meta), "Janeiro a fevereiro, de 2026 para 2027");
});

test("um mês só não vira intervalo", () => {
  assert.equal(mesesComparados({ ...meta, comparacao: { ...meta.comparacao, meses: [1] } }), "janeiro");
});
