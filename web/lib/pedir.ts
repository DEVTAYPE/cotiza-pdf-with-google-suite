// Llamadas del navegador a las rutas /api/* propias. Módulo puro (usa fetch estándar).
// Nunca lanza: los fallos de red y las respuestas raras se convierten en un error con mensaje en español.

import type { RespuestaApi } from "./tipos.ts";

export const MENSAJE_SIN_CONEXION = "No pudimos conectar. Revisa tu internet e inténtalo de nuevo.";

/** Códigos propios del navegador, además de los del contrato. */
export type CodigoNavegador = "SIN_CONEXION" | "CANCELADA" | "NO_AUTORIZADO";

const error = <T>(codigo: string, mensaje: string): RespuestaApi<T> => ({ ok: false, error: { codigo, mensaje } });

/**
 * GET o POST a una ruta propia. Si la sesión terminó (401), lleva al login.
 * `alSesionTerminada` se puede sustituir en pruebas.
 */
export async function pedirApi<T>(
  url: string,
  init: RequestInit = {},
  alSesionTerminada: () => void = () => globalThis.location?.replace("/login"),
): Promise<RespuestaApi<T>> {
  let respuesta: Response;
  try {
    respuesta = await fetch(url, { cache: "no-store", ...init });
  } catch (e) {
    if (e instanceof DOMException && e.name === "AbortError") return error("CANCELADA", "");
    return error("SIN_CONEXION", MENSAJE_SIN_CONEXION);
  }
  if (respuesta.status === 401) {
    alSesionTerminada();
    return error("NO_AUTORIZADO", "Tu sesión terminó. Vuelve a ingresar tu contraseña.");
  }
  try {
    const cuerpo = (await respuesta.json()) as RespuestaApi<T>;
    if (typeof cuerpo !== "object" || cuerpo === null || typeof cuerpo.ok !== "boolean") throw new Error("forma");
    if (!cuerpo.ok && (typeof cuerpo.error?.mensaje !== "string" || !cuerpo.error.mensaje)) {
      return error(cuerpo.error?.codigo ?? "ERROR_INTERNO", MENSAJE_SIN_CONEXION);
    }
    return cuerpo;
  } catch (e) {
    if (e instanceof DOMException && e.name === "AbortError") return error("CANCELADA", "");
    return error("SIN_CONEXION", MENSAJE_SIN_CONEXION);
  }
}

/** POST con cuerpo JSON. */
export function enviarJson<T>(url: string, datos: unknown, init: RequestInit = {}): Promise<RespuestaApi<T>> {
  return pedirApi<T>(url, {
    ...init,
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(datos),
  });
}
