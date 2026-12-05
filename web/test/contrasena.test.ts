import { test } from "node:test";
import assert from "node:assert/strict";
import { crearHash, leerHash, verificarContrasena } from "../lib/servidor/contrasena.ts";

// Parámetros bajos para que las pruebas sean rápidas (el script usa N = 2^17).
const RAPIDO = { N: 2 ** 14, r: 8, p: 1 };
const CONTRASENA = "una frase larga de prueba, ñandú 2026";

test("contraseña correcta", async () => {
  const hash = await crearHash(CONTRASENA, RAPIDO);
  assert.match(hash, /^scrypt\$16384\$8\$1\$[A-Za-z0-9+/=]+\$[A-Za-z0-9+/=]+$/);
  assert.equal(await verificarContrasena(CONTRASENA, hash), true);
});

test("contraseña incorrecta", async () => {
  const hash = await crearHash(CONTRASENA, RAPIDO);
  assert.equal(await verificarContrasena(CONTRASENA + " ", hash), false);
  assert.equal(await verificarContrasena("otra cosa totalmente distinta", hash), false);
  assert.equal(await verificarContrasena("", hash), false);
  assert.equal(await verificarContrasena("x".repeat(201), hash), false);
  assert.equal(await verificarContrasena(undefined, hash), false);
});

test("hash mal formado: false, nunca excepción", async () => {
  const bueno = await crearHash(CONTRASENA, RAPIDO);
  const [, , , , sal, clave] = bueno.split("$");
  const casos: unknown[] = [
    undefined,
    null,
    42,
    "",
    "texto plano",
    "bcrypt$16384$8$1$" + sal + "$" + clave,
    `scrypt$16384$8$1$${sal}`, // falta una parte
    `scrypt$16384$8$1$${sal}$${clave}$extra`,
    `scrypt$10000$8$1$${sal}$${clave}`, // N no es potencia de 2
    `scrypt$1024$8$1$${sal}$${clave}`, // N demasiado bajo
    `scrypt$${2 ** 24}$8$1$${sal}$${clave}`, // N demasiado alto
    `scrypt$16384$0$1$${sal}$${clave}`,
    `scrypt$16384$8$99$${sal}$${clave}`,
    `scrypt$16384$8$1$no*es*base64$${clave}`,
    `scrypt$16384$8$1$${sal}$AAAA`, // clave demasiado corta
    // Lo que queda si Next.js expande los "$" de .env.local sin escapar.
    bueno.replace(/\$\d+/g, ""),
  ];
  for (const caso of casos) {
    assert.equal(leerHash(caso), null, String(caso));
    assert.equal(await verificarContrasena(CONTRASENA, caso), false, String(caso));
  }
});
