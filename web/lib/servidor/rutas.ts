// Pasos comunes de los Route Handlers que hablan con Apps Script. Solo servidor.
import "server-only";

import type { NextRequest } from "next/server";
import type { Respuesta } from "../firma.ts";
import { NOMBRE_COOKIE_SESION, sesionActiva } from "./acceso.ts";
import { estadoParaCodigo, responderError, responderExito } from "./api.ts";

/** true si la petición trae una sesión vigente (proxy.ts ya filtró; aquí se verifica otra vez). */
export function tieneSesion(request: NextRequest): Promise<boolean> {
  return sesionActiva(request.cookies.get(NOMBRE_COOKIE_SESION)?.value);
}

export const MENSAJE_TIEMPO_AGOTADO = "Google tardó demasiado. Revisa la hoja antes de reintentar.";

export const respuestaInesperada = (accion: string) => {
  console.error(`[apps-script] ${accion} respondió con un formato inesperado`);
  return responderError("ERROR_INTERNO", "El servidor respondió algo inesperado. Inténtalo de nuevo en unos minutos.", 502);
};

/**
 * Convierte la respuesta de Apps Script en la respuesta HTTP. `transformar` revisa y recorta los datos;
 * si devuelve null, la forma no es la esperada (502).
 */
export function responderDeAppsScript<T, R>(accion: string, respuesta: Respuesta<T>, transformar: (datos: T) => R | null): Response {
  if (!respuesta.ok) {
    // Sin respuesta de Apps Script la acción pudo ejecutarse: códigos propios para que la web no la dé por fallida.
    if (respuesta.falla === "tiempo") return responderError("TIEMPO_AGOTADO", MENSAJE_TIEMPO_AGOTADO, 504);
    if (respuesta.falla) return responderError("SIN_RESPUESTA", respuesta.error.mensaje, 502);
    const { codigo, mensaje, campos } = respuesta.error;
    return responderError(codigo, mensaje, estadoParaCodigo(codigo), campos);
  }
  const datos = transformar(respuesta.datos);
  return datos === null ? respuestaInesperada(accion) : responderExito(datos);
}
