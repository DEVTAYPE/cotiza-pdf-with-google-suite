import type { NextRequest } from "next/server";
import { NOMBRE_COOKIE_SESION, sesionActiva } from "@/lib/servidor/acceso";
import { estadoParaCodigo, noAutorizado, responderError, responderExito } from "@/lib/servidor/api";
import { llamarAppsScript } from "@/lib/servidor/apps-script";

/** Comprueba la conexión con Apps Script. Respuesta: { ok, datos: { hora } } (ISO 8601, hora de Lima). */
export async function GET(request: NextRequest) {
  if (!(await sesionActiva(request.cookies.get(NOMBRE_COOKIE_SESION)?.value))) return noAutorizado();

  const respuesta = await llamarAppsScript<{ hora?: unknown }>("ping");
  if (!respuesta.ok) {
    const { codigo, mensaje } = respuesta.error;
    return responderError(codigo, mensaje, estadoParaCodigo(codigo));
  }
  if (typeof respuesta.datos.hora !== "string") {
    console.error("[apps-script] ping respondió sin hora");
    return responderError("ERROR_INTERNO", "El servidor respondió algo inesperado. Inténtalo de nuevo en unos minutos.", 502);
  }
  return responderExito({ hora: respuesta.datos.hora });
}
