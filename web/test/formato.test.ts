import { test } from "node:test";
import assert from "node:assert/strict";
import { formatearFecha, formatearFechaHora, formatearMoneda, formatearMontoEditable, parsearMonto } from "../lib/formato.ts";

// Intl puede usar espacio normal o espacio duro entre "S/" y el número.
const normal = (s: string) => s.replace(/\s/g, " ");

test("formatearMoneda usa S/, miles con coma y 2 decimales", () => {
  assert.equal(normal(formatearMoneda(123450)), "S/ 1,234.50");
  assert.equal(normal(formatearMoneda(0)), "S/ 0.00");
  assert.equal(normal(formatearMoneda(5)), "S/ 0.05");
  assert.equal(normal(formatearMoneda(100000000)), "S/ 1,000,000.00");
});

test("formatearMontoEditable no lleva símbolo", () => {
  assert.equal(formatearMontoEditable(125050), "1,250.50");
});

test("formatearFecha usa dd/mm/aaaa en hora de Lima", () => {
  assert.equal(formatearFecha("2026-11-30T15:00:00-05:00"), "30/11/2026");
  // 03:00 UTC del 1/12 todavía es 30/11 en Lima (UTC-5).
  assert.equal(formatearFecha("2026-12-01T03:00:00Z"), "30/11/2026");
  assert.equal(formatearFecha("2027-01-05T05:00:00Z"), "05/01/2027");
});

test("formatearFecha devuelve vacío si la fecha no es válida", () => {
  assert.equal(formatearFecha("no es fecha"), "");
});

test("parsearMonto entiende los formatos habituales", () => {
  const casos: Array<[string, number | null]> = [
    ["1250", 125000],
    ["1250.5", 125050],
    ["1,250.50", 125050],
    ["1.250,50", 125050],
    ["12,5", 1250],
    ["12,50", 1250],
    ["1,250", 125000],
    ["S/ 12", 1200],
    ["0.07", 7],
    ["", null],
    ["abc", null],
    ["-5", null],
    ["1.234", null],
    ["12.345", null],
  ];
  for (const [entrada, esperado] of casos) {
    assert.equal(parsearMonto(entrada), esperado, `parsearMonto(${JSON.stringify(entrada)})`);
  }
});

test("formatearFechaHora usa dd/mm/aaaa, hh:mm (24 h) en hora de Lima", () => {
  assert.equal(formatearFechaHora("2026-11-30T07:30:00.123-05:00"), "30/11/2026, 07:30");
  assert.equal(formatearFechaHora("2026-12-01T03:15:00Z"), "30/11/2026, 22:15");
  assert.equal(formatearFechaHora("no es fecha"), "");
});
