// Puente servidor → Apps Script. Solo lo usan los Route Handlers.
// "server-only" hace fallar el build si un Client Component llega a importarlo, así la URL /exec
// y el secreto nunca terminan en el bundle del navegador.
import "server-only";

import { llamar } from "../cliente-apps-script.ts";
import type { Accion, Datos, Respuesta } from "../firma.ts";
import { ErrorConfiguracion, variable } from "./entorno.ts";

/** Tiempo máximo de espera: generar un PDF tarda 10–15 s; con 60 s sobra margen. */
export const TIEMPO_MAXIMO_APPS_SCRIPT_MS = 60_000;

const MENSAJE_CONFIGURACION = "El servicio no está bien configurado. Avisa al administrador.";

/**
 * Firma y envía una acción a Apps Script. Nunca lanza.
 * Demora de más de 60 s, fallo de red o respuesta rara → ERROR_INTERNO con un mensaje en español.
 */
export async function llamarAppsScript<T = Datos>(
  accion: Accion,
  datos: Datos = {},
  tiempoMaximoMs: number = TIEMPO_MAXIMO_APPS_SCRIPT_MS,
): Promise<Respuesta<T>> {
  let url: string;
  let secreto: string;
  try {
    url = variable("APPS_SCRIPT_URL");
    secreto = variable("APPS_SCRIPT_HMAC_SECRETO");
  } catch (e) {
    if (e instanceof ErrorConfiguracion) return { ok: false, error: { codigo: "ERROR_INTERNO", mensaje: MENSAJE_CONFIGURACION } };
    throw e;
  }

  const inicio = Date.now();
  // lib/cliente-apps-script.ts aplica AbortSignal.timeout(tiempoMaximoMs) y convierte los fallos en ERROR_INTERNO.
  const respuesta = await llamar<T>(url, secreto, accion, datos, { tiempoMaximoMs });
  if (!respuesta.ok && respuesta.error.codigo === "ERROR_INTERNO") {
    // Solo la acción, el código y la duración: nunca datos personales ni la URL.
    console.error(`[apps-script] ${accion} → ERROR_INTERNO en ${Date.now() - inicio} ms`);
    if (respuesta.falla === "tiempo") {
      return {
        ok: false,
        falla: "tiempo",
        error: {
          codigo: "ERROR_INTERNO",
          mensaje: "Google está tardando más de lo normal en responder. Espera un momento e inténtalo de nuevo.",
        },
      };
    }
  }
  return respuesta;
}
