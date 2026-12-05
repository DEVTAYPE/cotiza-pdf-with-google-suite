import { test } from "node:test";
import assert from "node:assert/strict";
import {
  validarCliente,
  validarConfirmacion,
  validarGenerar,
  validarItems,
  validarListado,
  validarNotas,
  validarNumeroCotizacion,
  validarTextoBusqueda,
} from "../lib/validacion.ts";

// Espejo de gas/test/validacion.test.js: las reglas deben coincidir con Apps Script.
const clienteOk = { tipo_doc: "DNI", num_doc: "12345678", nombre: "Ana Pérez", correo: "ana@correo.pe" };
const cliente = (extra: Record<string, unknown>) => validarCliente({ ...clienteOk, ...extra });
const itemOk = { descripcion: "Instalación", unidad: "und", cantidad: 1, precio_unitario: 1000 };
const items = (extra: Record<string, unknown>, n = 1) => validarItems(Array.from({ length: n }, () => ({ ...itemOk, ...extra })));

test("cliente válido se normaliza", () => {
  const r = validarCliente({
    tipo_doc: " dni ",
    num_doc: " 1234 5678 ",
    nombre: "  Ana   Pérez ",
    correo: " ANA@Correo.PE ",
    telefono: "+51 987-654-321",
  });
  assert.equal(r.ok, true);
  assert.deepEqual(r.campos, {});
  assert.deepEqual(r.valor, { tipo_doc: "DNI", num_doc: "12345678", nombre: "Ana Pérez", correo: "ana@correo.pe", telefono: "+51987654321" });
});

test("cliente que no es objeto", () => {
  for (const c of [undefined, null, "x", []]) assert.ok(validarCliente(c).campos.cliente);
});

test("tipo_doc fuera de la lista", () => {
  assert.ok(cliente({ tipo_doc: "PASAPORTE" }).campos.tipo_doc);
  assert.ok(cliente({ tipo_doc: undefined }).campos.tipo_doc);
});

test("DNI: 8 dígitos", () => {
  assert.equal(cliente({ num_doc: "1234567" }).campos.num_doc, "El DNI debe tener 8 dígitos.");
  assert.ok(cliente({ num_doc: "123456789" }).campos.num_doc);
  assert.ok(cliente({ num_doc: "1234567A" }).campos.num_doc);
  assert.ok(cliente({ num_doc: 12345678 }).campos.num_doc, "número en vez de texto");
  assert.ok(cliente({ num_doc: "" }).campos.num_doc);
  assert.equal(cliente({ num_doc: "01234567" }).ok, true);
});

test("RUC: 11 dígitos con prefijo válido", () => {
  for (const p of ["10", "15", "16", "17", "20"]) assert.equal(cliente({ tipo_doc: "RUC", num_doc: `${p}123456789` }).ok, true, p);
  assert.ok(cliente({ tipo_doc: "RUC", num_doc: "30123456789" }).campos.num_doc);
  assert.ok(cliente({ tipo_doc: "RUC", num_doc: "2012345678" }).campos.num_doc);
});

test("CE: 9 a 12 alfanuméricos", () => {
  assert.equal(cliente({ tipo_doc: "CE", num_doc: "abc123456" }).valor?.num_doc, "ABC123456");
  assert.equal(cliente({ tipo_doc: "CE", num_doc: "123456789012" }).ok, true);
  assert.ok(cliente({ tipo_doc: "CE", num_doc: "12345678" }).campos.num_doc);
  assert.ok(cliente({ tipo_doc: "CE", num_doc: "1234567890123" }).campos.num_doc);
  assert.ok(cliente({ tipo_doc: "CE", num_doc: "12345-6789" }).campos.num_doc);
});

test("OTRO: 1 a 20 caracteres", () => {
  assert.equal(cliente({ tipo_doc: "OTRO", num_doc: "X" }).ok, true);
  assert.equal(cliente({ tipo_doc: "OTRO", num_doc: "A".repeat(20) }).ok, true);
  assert.ok(cliente({ tipo_doc: "OTRO", num_doc: "A".repeat(21) }).campos.num_doc);
});

test("nombre: 2 a 150 caracteres", () => {
  assert.ok(cliente({ nombre: "A" }).campos.nombre);
  assert.ok(cliente({ nombre: "   " }).campos.nombre);
  assert.ok(cliente({ nombre: "A".repeat(151) }).campos.nombre);
  assert.equal(cliente({ nombre: "A".repeat(150) }).ok, true);
});

test("correo obligatorio y válido", () => {
  assert.ok(cliente({ correo: "" }).campos.correo);
  assert.ok(cliente({ correo: undefined }).campos.correo);
  assert.equal(cliente({ correo: "ana@" }).campos.correo, "Escribe un correo válido, por ejemplo nombre@correo.com.");
  assert.ok(cliente({ correo: "ana correo@x.pe" }).campos.correo);
  assert.ok(cliente({ correo: "ana@x.p" }).campos.correo);
});

test("teléfono opcional de 6 a 15 dígitos con + opcional", () => {
  assert.equal(cliente({ telefono: "" }).ok, true);
  assert.equal(cliente({ telefono: null }).valor?.telefono, "");
  assert.equal(cliente({ telefono: "123456" }).ok, true);
  assert.equal(cliente({ telefono: "+123456789012345" }).ok, true);
  assert.ok(cliente({ telefono: "12345" }).campos.telefono);
  assert.ok(cliente({ telefono: "1234567890123456" }).campos.telefono);
  assert.ok(cliente({ telefono: "98765abc" }).campos.telefono);
  assert.ok(cliente({ telefono: 987654321 }).campos.telefono);
});

test("ítems: de 1 a 50", () => {
  assert.ok(validarItems([]).campos.items);
  assert.ok(validarItems("x").campos.items);
  assert.equal(items({}, 50).ok, true);
  assert.ok(items({}, 51).campos.items);
});

test("ítem válido se normaliza", () => {
  const r = validarItems([{ codigo: " S-01 ", descripcion: "  Mano   de obra ", unidad: " hora ", cantidad: 1.5, precio_unitario: 0 }]);
  assert.equal(r.ok, true);
  assert.deepEqual(r.valor, [{ codigo: "S-01", descripcion: "Mano de obra", unidad: "hora", cantidad: 1.5, precio_unitario: 0 }]);
});

test("descripción y unidad", () => {
  assert.equal(items({ descripcion: "" }).campos["items[0].descripcion"], "Escribe la descripción.");
  assert.ok(items({ descripcion: "x".repeat(301) }).campos["items[0].descripcion"]);
  assert.equal(items({ descripcion: "x".repeat(300) }).ok, true);
  assert.ok(items({ unidad: "" }).campos["items[0].unidad"]);
  assert.ok(items({ unidad: "x".repeat(21) }).campos["items[0].unidad"]);
});

test("cantidad: > 0, hasta 3 decimales, máximo 100000", () => {
  for (const c of [0, -1, "1", NaN, Infinity]) assert.ok(items({ cantidad: c }).campos["items[0].cantidad"], String(c));
  assert.equal(items({ cantidad: 0 }).campos["items[0].cantidad"], "La cantidad debe ser mayor que cero.");
  assert.ok(items({ cantidad: 1.0001 }).campos["items[0].cantidad"]);
  assert.ok(items({ cantidad: 100000.001 }).campos["items[0].cantidad"]);
  assert.equal(items({ cantidad: 100000, precio_unitario: 100 }).ok, true);
  assert.equal(items({ cantidad: 0.001 }).ok, true);
  assert.equal(items({ cantidad: 2.125 }).ok, true);
});

test("precio_unitario: entero de 0 a 100000000", () => {
  for (const p of [-1, 10.5, "1000", 100000001, null]) assert.ok(items({ precio_unitario: p }).campos["items[0].precio_unitario"], String(p));
  assert.equal(items({ precio_unitario: 0 }).ok, true);
  assert.equal(items({ precio_unitario: 100000000 }).ok, true);
});

test("importe de línea con tope para cálculo exacto", () => {
  assert.equal(items({ cantidad: 10000, precio_unitario: 100000000 }).ok, true);
  assert.ok(items({ cantidad: 10000.001, precio_unitario: 100000000 }).campos["items[0].cantidad"]);
});

test("campos indican la línea con error", () => {
  const r = validarItems([itemOk, { ...itemOk, cantidad: 0 }, null]);
  assert.deepEqual(Object.keys(r.campos).sort(), ["items[1].cantidad", "items[2]"]);
  assert.equal(r.valor, null);
});

test("notas opcionales de hasta 500 caracteres, en una línea", () => {
  assert.deepEqual(validarNotas(undefined), { ok: true, campos: {}, valor: "" });
  assert.equal(validarNotas("  Incluye\n materiales  ").valor, "Incluye materiales");
  assert.equal(validarNotas("x".repeat(500)).ok, true);
  assert.ok(validarNotas("x".repeat(501)).campos.notas);
  assert.ok(validarNotas(5).campos.notas);
});

test("texto de búsqueda", () => {
  assert.equal(validarTextoBusqueda("  an ").valor, "an");
  assert.ok(validarTextoBusqueda("a").campos.texto);
  assert.ok(validarTextoBusqueda(" a ").campos.texto);
  assert.ok(validarTextoBusqueda(undefined).campos.texto);
  assert.ok(validarTextoBusqueda("x".repeat(101)).campos.texto);
});

test("validarGenerar nombra los campos como Apps Script", () => {
  const ok = validarGenerar({
    cliente: clienteOk,
    items: [itemOk],
    notas: " Hola ",
    idempotencia: "3F2B8C1A-1D2E-4F3A-9B8C-7D6E5F4A3B2C",
    total: 999,
  });
  assert.equal(ok.ok, true);
  assert.equal(ok.valor?.idempotencia, "3f2b8c1a-1d2e-4f3a-9b8c-7d6e5f4a3b2c");
  assert.equal(ok.valor?.notas, "Hola");
  assert.equal("total" in (ok.valor ?? {}), false);

  const mal = validarGenerar({ cliente: { ...clienteOk, num_doc: "1" }, items: [{ ...itemOk, cantidad: 0 }], notas: "x".repeat(501), idempotencia: "no-uuid" });
  assert.deepEqual(Object.keys(mal.campos).sort(), ["cliente.num_doc", "idempotencia", "items[0].cantidad", "notas"]);
  assert.deepEqual(Object.keys(validarGenerar(null).campos).sort(), ["cliente", "idempotencia", "items"]);
  // UUID v1 (no v4): rechazado, como en Apps Script.
  assert.ok(validarGenerar({ cliente: clienteOk, items: [itemOk], idempotencia: "3f2b8c1a-1d2e-1f3a-9b8c-7d6e5f4a3b2c" }).campos.idempotencia);
});

test("validarNumeroCotizacion", () => {
  assert.equal(validarNumeroCotizacion(" cot-2026-0001 ").valor, "COT-2026-0001");
  for (const n of ["COT-2026-1", "COT-26-0001", "2026-0001", "COT-2026-0001/../x", "", 5, undefined]) {
    assert.ok(validarNumeroCotizacion(n).campos.numero, String(n));
  }
});

// Espejo de validarListar (gas/test/historial.test.js), con los valores como llegan en la URL.
test("validarListado: valores por defecto", () => {
  assert.deepEqual(validarListado({}), { ok: true, campos: {}, valor: { q: "", estado: "", pagina: 1 } });
  assert.deepEqual(validarListado({ q: null, estado: null, pagina: null }).valor, { q: "", estado: "", pagina: 1 });
  assert.deepEqual(validarListado({ q: "  ", estado: "", pagina: "" }).valor, { q: "", estado: "", pagina: 1 });
});

test("validarListado normaliza", () => {
  assert.deepEqual(validarListado({ q: " José   García ", estado: " enviada ", pagina: "2" }).valor, { q: "José García", estado: "ENVIADA", pagina: 2 });
  for (const estado of ["GENERADA", "ENVIADA", "ANULADA", "ERROR"]) assert.equal(validarListado({ estado }).ok, true, estado);
});

test("validarListado rechaza estado, página y búsqueda fuera de regla", () => {
  for (const estado of ["GENERANDO", "TODAS", "x"]) assert.ok(validarListado({ estado }).campos.estado, estado);
  for (const pagina of ["0", "-1", "1.5", "abc", "1e3", "100000"]) assert.ok(validarListado({ pagina }).campos.pagina, pagina);
  assert.equal(validarListado({ pagina: "99999" }).ok, true);
  assert.ok(validarListado({ q: "x".repeat(101) }).campos.q);
  assert.equal(validarListado({ q: "x".repeat(100) }).ok, true);
});

test("validarConfirmacion exige confirmar === true", () => {
  assert.equal(validarConfirmacion({ confirmar: true }).ok, true);
  for (const c of [{}, { confirmar: "true" }, { confirmar: 1 }, null, [], "x"]) assert.ok(validarConfirmacion(c).campos.confirmar, JSON.stringify(c));
});
