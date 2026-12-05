import { test } from "node:test";
import assert from "node:assert/strict";
import { analizarFormulario, estaVacio, formularioVacio, normalizarFormulario } from "../lib/formulario.ts";
import type { EstadoFormulario, ItemFormulario } from "../lib/formulario.ts";

const item = (id: string, extra: Partial<ItemFormulario> = {}): ItemFormulario => ({
  id,
  codigo: "",
  descripcion: "Instalación",
  unidad: "und",
  cantidad: "1",
  precio: "100.00",
  ...extra,
});

const completo = (extra: Partial<EstadoFormulario> = {}): EstadoFormulario => ({
  modoCliente: "elegido",
  cliente: { tipo_doc: "DNI", num_doc: "12345678", nombre: "Ana Pérez", correo: "ana@correo.pe", telefono: "" },
  items: [item("a")],
  notas: "",
  ...extra,
});

test("formulario vacío: está vacío y pide cliente e ítems", () => {
  const f = formularioVacio();
  assert.equal(estaVacio(f), true);
  const a = analizarFormulario(f, 18, false);
  assert.ok(a.errores.cliente);
  assert.ok(a.errores.items);
  assert.deepEqual(a.pendientes, ["elegir un cliente", "agregar al menos un ítem"]);
  assert.equal(a.datos, null);
  assert.deepEqual(a.totales, { importes: [], subtotal: 0, igv: 0, total: 0 });
});

test("formulario completo: datos normalizados y totales iguales a calcularTotales", () => {
  const f = completo({
    items: [item("a", { codigo: "P-001", cantidad: "2,5", precio: "45.90" }), item("b", { cantidad: "3", precio: "S/ 80" }), item("c", { cantidad: "0.333", precio: "3" })],
    notas: "  Incluye\nmateriales ",
  });
  const a = analizarFormulario(f, 18, false);
  assert.deepEqual(a.errores, {});
  assert.deepEqual(a.pendientes, []);
  assert.deepEqual(a.importes, { a: 11475, b: 24000, c: 100 });
  assert.deepEqual(a.totales, { importes: [11475, 24000, 100], subtotal: 35575, igv: 6404, total: 41979 });
  assert.deepEqual(a.datos?.items[0], { codigo: "P-001", descripcion: "Instalación", unidad: "und", cantidad: 2.5, precio_unitario: 4590 });
  assert.equal(a.datos?.notas, "Incluye materiales");
  assert.equal(a.datos?.cliente.nombre, "Ana Pérez");
});

test("errores de ítem usan el id y los textos que no se entienden tienen su propio mensaje", () => {
  const f = completo({
    items: [item("a"), item("b", { cantidad: "dos", precio: "" }), item("c", { descripcion: " ", cantidad: "0" })],
  });
  const a = analizarFormulario(f, 18, false);
  assert.equal(a.errores["items.b.cantidad"], "Escribe un número, por ejemplo 2.5.");
  assert.equal(a.errores["items.b.precio"], "Escribe el precio.");
  assert.equal(a.errores["items.c.descripcion"], "Escribe la descripción.");
  assert.equal(a.errores["items.c.cantidad"], "La cantidad debe ser mayor que cero.");
  assert.deepEqual(a.pendientes, ["revisar los ítems 2, 3"]);
  assert.equal(a.importes.b, null);
  // El total en vivo suma solo las líneas con números válidos (la "a").
  assert.equal(a.totales.subtotal, 10000);
  assert.equal(a.datos, null);
});

test("cliente nuevo con errores y notas largas", () => {
  const f = completo({ modoCliente: "nuevo", cliente: { tipo_doc: "DNI", num_doc: "123", nombre: "Ana", correo: "ana@", telefono: "" }, notas: "x".repeat(501) });
  const a = analizarFormulario(f, 18, false);
  assert.ok(a.errores["cliente.num_doc"]);
  assert.ok(a.errores["cliente.correo"]);
  assert.ok(a.errores.notas);
  assert.deepEqual(a.pendientes, ["revisar los datos del cliente", "acortar las notas"]);
});

test("con IGV incluido, el total es la suma de importes", () => {
  const a = analizarFormulario(completo({ items: [item("a", { precio: "118" })] }), 18, true);
  assert.deepEqual(a.totales, { importes: [11800], subtotal: 10000, igv: 1800, total: 11800 });
});

test("normalizarFormulario repara lo leído del borrador", () => {
  assert.equal(normalizarFormulario(null), null);
  assert.equal(normalizarFormulario("x"), null);
  const f = normalizarFormulario({ modoCliente: "raro", cliente: { nombre: 5 }, items: [{ id: "a", cantidad: 2 }, null, { id: "a" }], notas: "hola" });
  assert.ok(f);
  assert.equal(f.modoCliente, "buscar");
  assert.equal(f.cliente.tipo_doc, "DNI");
  assert.equal(f.cliente.nombre, "");
  assert.equal(f.items.length, 2);
  assert.equal(f.items[0].cantidad, "");
  assert.notEqual(f.items[0].id, f.items[1].id);
  assert.equal(f.notas, "hola");
});
