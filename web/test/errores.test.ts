import { test } from "node:test";
import assert from "node:assert/strict";
import { debeCambiarClave, mensajeError, MENSAJES_ERROR, nuevaClaveIdempotencia } from "../lib/errores.ts";
import { RE_UUID_V4 } from "../lib/validacion.ts";

test("mensajes por código", () => {
  assert.equal(mensajeError("YA_ENVIADA"), "Esta cotización ya fue enviada.");
  assert.equal(mensajeError("CUOTA_AGOTADA"), "Llegaste al límite diario de correos de Gmail. La cotización quedó guardada; envíala mañana.");
  assert.equal(mensajeError("TIEMPO_AGOTADO"), "Google tardó demasiado. Revisa la hoja antes de reintentar.");
  for (const c of ["ERROR_INTERNO", "ESTADO_INVALIDO", "DATOS_INVALIDOS", "SIN_RESPUESTA", "cualquiera"]) {
    assert.equal(mensajeError(c), MENSAJES_ERROR.GENERICO, c);
  }
});

test("la clave se conserva solo si no hubo respuesta de Google", () => {
  for (const c of ["TIEMPO_AGOTADO", "SIN_RESPUESTA", "SIN_CONEXION"]) assert.equal(debeCambiarClave(c), false, c);
  for (const c of ["ERROR_INTERNO", "DATOS_INVALIDOS", "ESTADO_INVALIDO"]) assert.equal(debeCambiarClave(c), true, c);
});

test("nuevaClaveIdempotencia es UUID v4, también sin crypto.randomUUID", () => {
  assert.match(nuevaClaveIdempotencia(), RE_UUID_V4);
  const original = crypto.randomUUID;
  try {
    // @ts-expect-error se simula un contexto no seguro (http por IP local)
    crypto.randomUUID = undefined;
    const claves = new Set(Array.from({ length: 50 }, nuevaClaveIdempotencia));
    assert.equal(claves.size, 50);
    for (const c of claves) assert.match(c, RE_UUID_V4);
  } finally {
    crypto.randomUUID = original;
  }
});
