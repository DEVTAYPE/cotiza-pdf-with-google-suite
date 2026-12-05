import { test, afterEach } from "node:test";
import assert from "node:assert/strict";
import { MENSAJE_SIN_CONEXION, pedirApi } from "../lib/pedir.ts";

const fetchOriginal = globalThis.fetch;
afterEach(() => {
  globalThis.fetch = fetchOriginal;
});

const conFetch = (f: () => Promise<Response>) => {
  globalThis.fetch = (() => f()) as typeof fetch;
};

test("respuesta correcta pasa tal cual", async () => {
  conFetch(async () => Response.json({ ok: true, datos: { x: 1 } }));
  assert.deepEqual(await pedirApi("/api/x"), { ok: true, datos: { x: 1 } });
});

test("error con mensaje pasa tal cual", async () => {
  const cuerpo = { ok: false, error: { codigo: "DATOS_INVALIDOS", mensaje: "Revisa.", campos: { a: "b" } } };
  conFetch(async () => Response.json(cuerpo, { status: 400 }));
  assert.deepEqual(await pedirApi("/api/x"), cuerpo);
});

test("401 avisa que la sesión terminó", async () => {
  conFetch(async () => new Response("", { status: 401 }));
  let llamado = false;
  const r = await pedirApi("/api/x", {}, () => (llamado = true));
  assert.equal(llamado, true);
  assert.equal(!r.ok && r.error.codigo, "NO_AUTORIZADO");
});

test("fallo de red o cuerpo que no es JSON: sin conexión", async () => {
  conFetch(async () => {
    throw new TypeError("failed");
  });
  const r1 = await pedirApi("/api/x");
  assert.equal(!r1.ok && r1.error.mensaje, MENSAJE_SIN_CONEXION);
  conFetch(async () => new Response("<html>", { status: 502 }));
  const r2 = await pedirApi("/api/x");
  assert.equal(!r2.ok && r2.error.codigo, "SIN_CONEXION");
});

test("petición cancelada", async () => {
  conFetch(async () => {
    throw new DOMException("x", "AbortError");
  });
  const r = await pedirApi("/api/x");
  assert.equal(!r.ok && r.error.codigo, "CANCELADA");
});
