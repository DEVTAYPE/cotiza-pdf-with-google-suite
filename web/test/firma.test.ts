import { test } from "node:test";
import assert from "node:assert/strict";
import { createHmac } from "node:crypto";
import { armarSobre, firmar } from "../lib/firma.ts";

const SECRETO = "prueba";
const PAYLOAD =
  '{"accion":"ping","datos":{},"ts":0,"nonce":"00000000-0000-4000-8000-000000000000"}';

test("el vector fijo coincide con node:crypto", async () => {
  const esperado = createHmac("sha256", SECRETO).update(PAYLOAD, "utf8").digest("hex");
  assert.equal(await firmar(SECRETO, PAYLOAD), esperado);
});

test("la firma es hex minúscula de 64 caracteres", async () => {
  assert.match(await firmar(SECRETO, PAYLOAD), /^[0-9a-f]{64}$/);
});

test("cambiar un carácter del payload cambia la firma", async () => {
  const otro = PAYLOAD.replace('"ts":0', '"ts":1');
  assert.notEqual(await firmar(SECRETO, otro), await firmar(SECRETO, PAYLOAD));
});

test("armarSobre con ts y nonce fijos produce el payload del vector", () => {
  const { payload } = armarSobre("ping", {}, { ts: 0, nonce: "00000000-0000-4000-8000-000000000000" });
  assert.equal(payload, PAYLOAD);
});

test("armarSobre genera ts actual y nonce UUID v4", () => {
  const antes = Date.now();
  const { payload } = armarSobre("ping");
  const p = JSON.parse(payload);
  assert.equal(p.accion, "ping");
  assert.deepEqual(p.datos, {});
  assert.ok(typeof p.ts === "number" && p.ts >= antes && p.ts <= Date.now());
  assert.match(p.nonce, /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/);
});
