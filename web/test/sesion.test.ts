import { test } from "node:test";
import assert from "node:assert/strict";
import { crearToken, DURACION_SESION_MS, verificarToken } from "../lib/sesion.ts";

const SECRETO = "secreto-de-prueba-con-mas-de-32-caracteres";
const AHORA = Date.UTC(2026, 10, 30, 12, 0, 0);

test("token válido dentro de su vigencia", async () => {
  const token = await crearToken(SECRETO, AHORA, DURACION_SESION_MS);
  assert.match(token, /^[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+$/);
  assert.equal(await verificarToken(SECRETO, token, AHORA), true);
  assert.equal(await verificarToken(SECRETO, token, AHORA + DURACION_SESION_MS - 1), true);
  const cuerpo = JSON.parse(Buffer.from(token.split(".")[0], "base64url").toString("utf8"));
  assert.deepEqual(cuerpo, { v: 1, exp: AHORA + DURACION_SESION_MS });
});

test("token vencido", async () => {
  const token = await crearToken(SECRETO, AHORA, 1000);
  assert.equal(await verificarToken(SECRETO, token, AHORA + 1000), false);
  assert.equal(await verificarToken(SECRETO, token, AHORA + DURACION_SESION_MS), false);
});

test("firma alterada, otro secreto o cuerpo cambiado: inválido", async () => {
  const token = await crearToken(SECRETO, AHORA, DURACION_SESION_MS);
  const [cuerpo, firma] = token.split(".");

  const ultimo = firma.at(-1) === "A" ? "B" : "A";
  assert.equal(await verificarToken(SECRETO, `${cuerpo}.${firma.slice(0, -1)}${ultimo}`, AHORA), false);
  assert.equal(await verificarToken("otro-secreto-con-mas-de-32-caracteres!!", token, AHORA), false);

  // Alargar la vigencia sin volver a firmar.
  const falso = Buffer.from(JSON.stringify({ v: 1, exp: AHORA + 10 * DURACION_SESION_MS })).toString("base64url");
  assert.equal(await verificarToken(SECRETO, `${falso}.${firma}`, AHORA), false);
});

test("formato roto: inválido sin lanzar", async () => {
  const token = await crearToken(SECRETO, AHORA, DURACION_SESION_MS);
  const casos: unknown[] = [
    undefined,
    null,
    123,
    "",
    "sin-punto",
    "a.b.c",
    `${token}.extra`,
    ".",
    "!!!.???",
    "x".repeat(1000),
    `${token.split(".")[0]}.`,
  ];
  for (const caso of casos) assert.equal(await verificarToken(SECRETO, caso, AHORA), false, String(caso));

  // Firmado bien pero con contenido que no es { v: 1, exp: número }.
  const { createHmac } = await import("node:crypto");
  for (const contenido of ['{"v":2,"exp":9999999999999}', '{"v":1,"exp":"mañana"}', "[]", "no es json"]) {
    const cuerpo = Buffer.from(contenido).toString("base64url");
    const firma = createHmac("sha256", SECRETO).update(cuerpo).digest("base64url");
    assert.equal(await verificarToken(SECRETO, `${cuerpo}.${firma}`, AHORA), false, contenido);
  }

  assert.equal(await verificarToken("", token, AHORA), false);
});
