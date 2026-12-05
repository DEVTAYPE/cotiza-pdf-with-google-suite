import { test } from "node:test";
import assert from "node:assert/strict";
import {
  accionesDisponibles,
  actualizarFila,
  armarConsulta,
  debeRecargar,
  hayFiltros,
  leerFiltros,
  leerItemHistorial,
  leerPaginaHistorial,
  mensajeErrorAccion,
} from "../lib/historial.ts";
import { MENSAJES_ERROR } from "../lib/errores.ts";
import type { ItemHistorial } from "../lib/tipos.ts";

const url = (q: string) => new URLSearchParams(q);

const item = (extra: Partial<ItemHistorial> = {}): ItemHistorial => ({
  numero: "COT-2026-0004",
  fecha: "2026-12-05T14:30:00-05:00",
  cliente_nombre: "José García",
  cliente_correo: "jose@correo.pe",
  total: 17266,
  estado: "ENVIADA",
  pdf_url: "https://drive.google.com/file/d/abc/view",
  enviada_en: "2026-12-05T14:35:00-05:00",
  reenvios: 0,
  ...extra,
});

test("leerFiltros: valores por defecto", () => {
  assert.deepEqual(leerFiltros(url("")), { q: "", estado: "", pagina: 1 });
});

test("leerFiltros normaliza y acepta valores válidos", () => {
  assert.deepEqual(leerFiltros(url("q=%20Jos%C3%A9%20%20Garc%C3%ADa%20&estado=enviada&pagina=2")), { q: "José García", estado: "ENVIADA", pagina: 2 });
});

test("leerFiltros: cada valor inválido vuelve a su valor por defecto", () => {
  assert.deepEqual(leerFiltros(url(`q=${"x".repeat(101)}&estado=ENVIADA&pagina=abc`)), { q: "", estado: "ENVIADA", pagina: 1 });
  assert.deepEqual(leerFiltros(url("estado=GENERANDO&pagina=0&q=ana")), { q: "ana", estado: "", pagina: 1 });
  assert.equal(leerFiltros(url("pagina=-3")).pagina, 1);
  assert.equal(leerFiltros(url("pagina=1.5")).pagina, 1);
});

test("armarConsulta omite los valores por defecto y escapa el texto", () => {
  assert.equal(armarConsulta({ q: "", estado: "", pagina: 1 }), "");
  assert.equal(armarConsulta({ q: "García & hijos", estado: "ENVIADA", pagina: 2 }), "?q=Garc%C3%ADa+%26+hijos&estado=ENVIADA&pagina=2");
  const ida = { q: "García & hijos", estado: "ANULADA" as const, pagina: 3 };
  assert.deepEqual(leerFiltros(url(armarConsulta(ida).slice(1))), ida);
});

test("hayFiltros", () => {
  assert.equal(hayFiltros({ q: "", estado: "", pagina: 3 }), false);
  assert.equal(hayFiltros({ q: "a", estado: "", pagina: 1 }), true);
  assert.equal(hayFiltros({ q: "", estado: "ERROR", pagina: 1 }), true);
});

test("acciones según el estado: anular nunca en ENVIADA", () => {
  assert.deepEqual(accionesDisponibles(item({ estado: "GENERADA" })), { abrir: true, enviar: true, reenviar: false, anular: true });
  assert.deepEqual(accionesDisponibles(item({ estado: "ENVIADA" })), { abrir: true, enviar: false, reenviar: true, anular: false });
  for (const estado of ["ANULADA", "ERROR", "GENERANDO"] as const) {
    assert.deepEqual(accionesDisponibles(item({ estado })), { abrir: true, enviar: false, reenviar: false, anular: false }, estado);
  }
  assert.equal(accionesDisponibles(item({ pdf_url: "" })).abrir, false);
});

test("números sin el formato oficial (datos de prueba) solo dejan abrir el PDF", () => {
  assert.deepEqual(accionesDisponibles(item({ numero: "COT-PRUEBA-0001", estado: "GENERADA", pdf_url: "" })), { abrir: false, enviar: false, reenviar: false, anular: false });
  assert.deepEqual(accionesDisponibles(item({ numero: "COT-PRUEBA-0002", estado: "ENVIADA" })), { abrir: true, enviar: false, reenviar: false, anular: false });
});

test("actualizarFila cambia solo esa fila", () => {
  const p = { items: [item(), item({ numero: "COT-2026-0003", estado: "GENERADA" })], total: 2, pagina: 1, paginas: 1 };
  const r = actualizarFila(p, "COT-2026-0004", { reenvios: 1, numero: "OTRO" });
  assert.equal(r.items[0].reenvios, 1);
  assert.equal(r.items[0].numero, "COT-2026-0004");
  assert.equal(r.items[1], p.items[1]);
  assert.equal(p.items[0].reenvios, 0, "no muta la página original");
  assert.equal(actualizarFila(p, "COT-2026-0003", { estado: "ANULADA" }).items[1].estado, "ANULADA");
});

test("leerItemHistorial acepta la forma del contrato y descarta lo demás", () => {
  assert.deepEqual(leerItemHistorial({ ...item(), extra: "x" }), item());
  assert.deepEqual(leerItemHistorial(item({ pdf_url: "", enviada_en: "" })), item({ pdf_url: "", enviada_en: "" }));
  for (const malo of [
    null, "x", { ...item(), numero: "" }, { ...item(), estado: "OTRO" }, { ...item(), total: 1.5 }, { ...item(), total: "100" },
    { ...item(), reenvios: -1 }, { ...item(), pdf_url: "https://evil.example/x" }, { ...item(), pdf_url: "javascript:alert(1)" },
    { ...item(), cliente_correo: undefined },
  ]) {
    assert.equal(leerItemHistorial(malo), null, JSON.stringify(malo));
  }
});

test("leerPaginaHistorial valida la página y filtra filas inválidas", () => {
  const r = leerPaginaHistorial({ items: [item(), { numero: 1 }], total: 2, pagina: 1, paginas: 1 });
  assert.deepEqual(r, { items: [item()], total: 2, pagina: 1, paginas: 1 });
  for (const malo of [null, {}, { items: {}, total: 0, pagina: 1, paginas: 1 }, { items: [], total: 0, pagina: 0, paginas: 1 }, { items: [], total: "1", pagina: 1, paginas: 1 }]) {
    assert.equal(leerPaginaHistorial(malo), null, JSON.stringify(malo));
  }
});

test("mensajeErrorAccion: usa el texto de Apps Script solo cuando explica el estado", () => {
  assert.equal(mensajeErrorAccion("ESTADO_INVALIDO", "La cotización COT-2026-0001 está anulada."), "La cotización COT-2026-0001 está anulada.");
  assert.equal(mensajeErrorAccion("NO_ENCONTRADO", "No encontramos la cotización COT-2026-0009."), "No encontramos la cotización COT-2026-0009.");
  assert.equal(mensajeErrorAccion("ESTADO_INVALIDO", ""), MENSAJES_ERROR.GENERICO);
  assert.equal(mensajeErrorAccion("CUOTA_AGOTADA", "otro"), MENSAJES_ERROR.CUOTA_AGOTADA);
  assert.equal(mensajeErrorAccion("ERROR_INTERNO", "detalle"), MENSAJES_ERROR.GENERICO);
});

test("debeRecargar tras errores que dejan la fila desactualizada", () => {
  for (const c of ["YA_ENVIADA", "ESTADO_INVALIDO", "NO_ENCONTRADO", "TIEMPO_AGOTADO", "SIN_RESPUESTA"]) assert.equal(debeRecargar(c), true, c);
  for (const c of ["CUOTA_AGOTADA", "SIN_CONEXION", "ERROR_INTERNO", "DATOS_INVALIDOS"]) assert.equal(debeRecargar(c), false, c);
});
