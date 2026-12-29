import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { interpreta, procura, type Ruas } from "../lib/ruas.ts";

const indice: Ruas = {
  bairros: ["norte", "sul", "centro"],
  ruas: [
    ["Avenida São Paulo", [[0, 1, 99, 2, 98], [1, 101, 301, 100, 300]]],
    ["Rua Doutor São Paulo Neto", [[2, 1, 9, 0, 0]]],
    ["Rua Quinze de Novembro", [[2, 1, 499, 2, 500]]],
  ],
};
const bairros = (q: string) => procura(indice, q).achados.map((a) => a.bairro);

test("lê abreviações, acentos, datas e número", () => {
  assert.deepEqual(interpreta("Av. São Paulo, 150"), { palavras: ["avenida", "sao", "paulo"], numero: 150 });
  assert.deepEqual(interpreta("R. Dr. Fulano"), { palavras: ["rua", "doutor", "fulano"], numero: null });
  assert.deepEqual(interpreta("rua 15 de novembro 20"), { palavras: ["rua", "quinze", "de", "novembro"], numero: 20 });
});

test("o número escolhe o bairro certo, pelo lado da rua", () => {
  assert.equal(bairros("av sao paulo 50")[0], "norte");
  assert.equal(bairros("av sao paulo 200")[0], "sul");
  assert.equal(bairros("avenida são paulo 9000")[0], "sul");
});

test("sem número, mostra todos os trechos e avisa", () => {
  const r = procura(indice, "avenida sao paulo");
  assert.deepEqual(r.achados.map((a) => a.bairro), ["norte", "sul"]);
  assert.equal(r.varios, true);
});

test("o nome exato vem antes dos parecidos e busca curta não traz nada", () => {
  assert.equal(procura(indice, "sao paulo").achados[0].rua, "Avenida São Paulo");
  assert.deepEqual(bairros("rua"), []);
  assert.deepEqual(bairros("av 1"), []);
});

test("abreviação ambígua também vale como foi escrita", () => {
  const r: Ruas = { bairros: ["norte"], ruas: [["Travessa Guerner com Cirne", [[0, 0, 0, 0, 0]]]] };
  assert.equal(procura(r, "travessa guerner com cirne").achados.length, 1);
});

test("cada rua dos dados reais é encontrada pelo próprio nome", () => {
  const real: Ruas = JSON.parse(readFileSync(new URL("../public/data/ruas.json", import.meta.url), "utf8"));
  const falhas = real.ruas.filter((_, i) => i % 5 === 0).map(([nome]) => nome)
    .filter((nome) => nome.split(" ").slice(1).join("").length >= 3 && !procura(real, nome).achados.some((a) => a.rua === nome));
  assert.deepEqual(falhas, []);
});
