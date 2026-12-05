import { test } from "node:test";
import assert from "node:assert/strict";
import { interpretarMontoDictado, interpretarNumeroDictado } from "../lib/numeros.ts";

test("interpretarNumeroDictado acepta cifras, decimales y moneda", () => {
  const casos: Array<[string, number | null]> = [
    ["2", 2],
    ["2,5", 2.5],
    ["2.5", 2.5],
    ["80 soles", 80],
    ["80 soles.", 80],
    ["S/ 80.50", 80.5],
    ["S/. 80", 80],
    ["s/80,50", 80.5],
    ["1 sol", 1],
    ["15 nuevos soles", 15],
    ["1,250.50", 1250.5],
    ["1.250,50", 1250.5],
    ["1,250", 1250],
    ["1.250.000", 1250000],
    ["0.125", 0.125],
    ["  3  ", 3],
    ["0", 0],
    ["dos", null],
    ["", null],
    ["-5", null],
    ["2 y medio", null],
    ["12,34,5", null],
    [",5", null],
    ["1.2.3,4", null],
  ];
  for (const [entrada, esperado] of casos) {
    assert.equal(interpretarNumeroDictado(entrada), esperado, `interpretarNumeroDictado(${JSON.stringify(entrada)})`);
  }
});

test("interpretarMontoDictado devuelve céntimos enteros", () => {
  const casos: Array<[string, number | null]> = [
    ["80", 8000],
    ["80 soles", 8000],
    ["S/ 80.50", 8050],
    ["80,5", 8050],
    ["1.005", null],
    ["1,250.50", 125050],
    ["0.07", 7],
    ["12.345", null],
    ["ochenta", null],
  ];
  for (const [entrada, esperado] of casos) {
    assert.equal(interpretarMontoDictado(entrada), esperado, `interpretarMontoDictado(${JSON.stringify(entrada)})`);
  }
});
