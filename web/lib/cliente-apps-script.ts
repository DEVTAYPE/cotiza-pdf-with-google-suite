// Cliente de la Web App de Apps Script. Solo se usa en el servidor.
// Módulo puro: recibe url y secreto como parámetros; no lee variables de entorno.

import { armarSobre, firmar } from "./firma.ts";
import type { Datos, FallaTransporte, Respuesta, RespuestaError, Sobre } from "./firma.ts";

const TIEMPO_MAXIMO_MS = 10_000;

/** Opciones de envío. `tiempoMaximoMs`: por defecto 10 s; generar un PDF puede tardar más. */
export type OpcionesEnvio = { tiempoMaximoMs?: number };

function errorInterno(mensaje: string, falla: FallaTransporte): RespuestaError {
  return { ok: false, error: { codigo: "ERROR_INTERNO", mensaje }, falla };
}

function esRespuesta(valor: unknown): valor is Respuesta {
  if (typeof valor !== "object" || valor === null) return false;
  const v = valor as { ok?: unknown; datos?: unknown; error?: { codigo?: unknown; mensaje?: unknown } };
  if (v.ok === true) return typeof v.datos === "object" && v.datos !== null;
  if (v.ok === false) return typeof v.error?.codigo === "string" && typeof v.error?.mensaje === "string";
  return false;
}

/** Arma y firma un sobre listo para enviar. */
export async function prepararSobre(secreto: string, accion: string, datos: Datos = {}): Promise<Sobre> {
  const { payload } = armarSobre(accion, datos);
  return { payload, firma: await firmar(secreto, payload) };
}

/** Envía un sobre ya firmado. Nunca lanza: los fallos de red vuelven como ERROR_INTERNO con `falla`. */
export async function enviarSobre<T = Datos>(
  url: string,
  sobre: Sobre,
  opciones: OpcionesEnvio = {},
): Promise<Respuesta<T>> {
  let respuesta: Response;
  try {
    // /exec responde 302 hacia script.googleusercontent.com; fetch sigue la redirección.
    respuesta = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(sobre),
      redirect: "follow",
      cache: "no-store",
      signal: AbortSignal.timeout(opciones.tiempoMaximoMs ?? TIEMPO_MAXIMO_MS),
    });
  } catch (e) {
    const vencido = e instanceof Error && e.name === "TimeoutError";
    return errorInterno(
      vencido
        ? "El servidor tardó demasiado en responder. Inténtalo de nuevo."
        : "No pudimos conectar con el servidor. Revisa tu conexión e inténtalo de nuevo.",
      vencido ? "tiempo" : "red",
    );
  }

  let cuerpo: unknown;
  try {
    cuerpo = await respuesta.json();
  } catch {
    return errorInterno("El servidor respondió algo inesperado. Inténtalo de nuevo en unos minutos.", "respuesta");
  }
  if (!esRespuesta(cuerpo)) {
    return errorInterno("El servidor respondió algo inesperado. Inténtalo de nuevo en unos minutos.", "respuesta");
  }
  return cuerpo as Respuesta<T>;
}

/** Firma y envía una acción a Apps Script. */
export async function llamar<T = Datos>(
  url: string,
  secreto: string,
  accion: string,
  datos: Datos = {},
  opciones: OpcionesEnvio = {},
): Promise<Respuesta<T>> {
  return enviarSobre<T>(url, await prepararSobre(secreto, accion, datos), opciones);
}
