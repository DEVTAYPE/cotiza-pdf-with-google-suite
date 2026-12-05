import { test } from "node:test";
import assert from "node:assert/strict";
import { leerJson, origenValido, prepararPost, TAMANO_MAXIMO_CUERPO } from "../lib/servidor/api.ts";

function post(cuerpo: BodyInit | null, cabeceras: Record<string, string> = {}): Request {
  return new Request("http://localhost:3000/api/login", {
    method: "POST",
    headers: { host: "localhost:3000", origin: "http://localhost:3000", "content-type": "application/json", ...cabeceras },
    body: cuerpo,
    // @ts-expect-error duplex es necesario en Node para cuerpos en stream
    duplex: "half",
  });
}

test("Origin del mismo host: aceptado", async () => {
  assert.equal(origenValido(post("{}")), true);
  const r = await prepararPost(post('{"contrasena":"x"}'));
  assert.deepEqual(r.ok && r.valor, { contrasena: "x" });
});

test("Origin distinto, ausente o 'null': rechazado con 403", async () => {
  for (const origen of ["https://otro-sitio.com", "http://localhost:3001", "null", "no es url"]) {
    const req = post("{}", { origin: origen });
    assert.equal(origenValido(req), false, origen);
    const r = await prepararPost(req);
    assert.equal(r.ok, false);
    if (!r.ok) {
      assert.equal(r.respuesta.status, 403);
      assert.equal(r.respuesta.headers.get("cache-control"), "no-store");
      const cuerpo = await r.respuesta.json();
      assert.equal(cuerpo.ok, false);
      assert.equal(cuerpo.error.codigo, "ORIGEN_INVALIDO");
    }
  }
  const sinOrigen = new Request("http://localhost:3000/api/login", { method: "POST", headers: { host: "localhost:3000" } });
  assert.equal(origenValido(sinOrigen), false);
});

test("cuerpo de más de 100 KB: rechazado con 413 (con y sin Content-Length)", async () => {
  const grande = JSON.stringify({ relleno: "x".repeat(TAMANO_MAXIMO_CUERPO) });

  const conLargo = await leerJson(post(grande, { "content-length": String(Buffer.byteLength(grande)) }));
  assert.equal(!conLargo.ok && conLargo.respuesta.status, 413);

  // Sin Content-Length: se corta al leer el stream.
  const bytes = new TextEncoder().encode(grande);
  const stream = new ReadableStream<Uint8Array>({
    start(c) {
      for (let i = 0; i < bytes.length; i += 8192) c.enqueue(bytes.slice(i, i + 8192));
      c.close();
    },
  });
  const sinLargo = await leerJson(post(stream));
  assert.equal(!sinLargo.ok && sinLargo.respuesta.status, 413);
  if (!sinLargo.ok) assert.equal((await sinLargo.respuesta.json()).error.codigo, "CUERPO_DEMASIADO_GRANDE");

  // Justo en el límite sí pasa.
  const justo = JSON.stringify({ r: "x".repeat(TAMANO_MAXIMO_CUERPO - 8) }); // {"r":""} = 8 bytes
  assert.equal(Buffer.byteLength(justo), TAMANO_MAXIMO_CUERPO);
  assert.equal((await leerJson(post(justo))).ok, true);
});

test("cuerpo que no es un objeto JSON o sin Content-Type JSON: 400", async () => {
  for (const cuerpo of ["no es json", "[1,2]", "null", '"texto"', ""]) {
    const r = await leerJson(post(cuerpo));
    assert.equal(!r.ok && r.respuesta.status, 400, cuerpo);
  }
  const r = await leerJson(post("{}", { "content-type": "text/plain" }));
  assert.equal(!r.ok && r.respuesta.status, 400);
});
