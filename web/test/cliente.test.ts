import { test } from "node:test";
import assert from "node:assert/strict";
import { createServer } from "node:http";
import type { AddressInfo } from "node:net";
import { enviarSobre } from "../lib/cliente-apps-script.ts";

// Servidor local que responde JSON del contrato después de `demoraMs`.
async function servidor(demoraMs: number) {
  const s = createServer((_req, res) => {
    setTimeout(() => {
      res.setHeader("Content-Type", "application/json");
      res.end(JSON.stringify({ ok: true, datos: { pong: true } }));
    }, demoraMs);
  });
  await new Promise<void>((r) => s.listen(0, "127.0.0.1", r));
  const { port } = s.address() as AddressInfo;
  return { url: `http://127.0.0.1:${port}/`, cerrar: () => new Promise((r) => s.close(r)) };
}

const sobre = { payload: "{}", firma: "0".repeat(64) };

test("tiempoMaximoMs corto: ERROR_INTERNO por demora", async () => {
  const s = await servidor(300);
  try {
    const r = await enviarSobre(s.url, sobre, { tiempoMaximoMs: 50 });
    assert.equal(r.ok, false);
    assert.equal(!r.ok && r.error.codigo, "ERROR_INTERNO");
    assert.match(!r.ok ? r.error.mensaje : "", /tardó demasiado/);
    assert.equal(!r.ok && r.falla, "tiempo");
  } finally {
    await s.cerrar();
  }
});

test("tiempoMaximoMs suficiente: devuelve la respuesta", async () => {
  const s = await servidor(50);
  try {
    assert.deepEqual(await enviarSobre(s.url, sobre, { tiempoMaximoMs: 2000 }), { ok: true, datos: { pong: true } });
  } finally {
    await s.cerrar();
  }
});

test("sin servidor: falla de red; cuerpo que no es JSON: falla de respuesta", async () => {
  const r1 = await enviarSobre("http://127.0.0.1:1/", sobre, { tiempoMaximoMs: 2000 });
  assert.equal(!r1.ok && r1.falla, "red");

  const s = createServer((_req, res) => res.end("<html>Autoriza la app</html>"));
  await new Promise<void>((r) => s.listen(0, "127.0.0.1", r));
  try {
    const { port } = s.address() as AddressInfo;
    const r2 = await enviarSobre(`http://127.0.0.1:${port}/`, sobre, { tiempoMaximoMs: 2000 });
    assert.equal(!r2.ok && r2.error.codigo, "ERROR_INTERNO");
    assert.equal(!r2.ok && r2.falla, "respuesta");
  } finally {
    await new Promise((r) => s.close(r));
  }
});
