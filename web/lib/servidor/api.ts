// Utilidades comunes de los Route Handlers. Solo servidor.
// No lee variables de entorno ni importa Next.js: usa Request/Response estándar (se prueba con node --test).
// Formato de respuesta igual al contrato de docs/API.md: { ok: true, datos } | { ok: false, error }.

import type { CodigoError, Datos } from "../firma.ts";

/** Códigos del contrato más los propios de la capa web. */
export type CodigoErrorWeb =
  | CodigoError
  | "NO_AUTORIZADO"
  | "ORIGEN_INVALIDO"
  | "CUERPO_DEMASIADO_GRANDE"
  // Apps Script no respondió a tiempo (504) o no se pudo leer su respuesta (502). La acción pudo ejecutarse.
  | "TIEMPO_AGOTADO"
  | "SIN_RESPUESTA";

export const TAMANO_MAXIMO_CUERPO = 100 * 1024;

const CABECERAS = { "Cache-Control": "no-store" } as const;

export function responderExito<T = Datos>(datos: T, estado = 200, cabeceras: HeadersInit = {}): Response {
  const headers = new Headers(cabeceras);
  headers.set("Cache-Control", CABECERAS["Cache-Control"]);
  return Response.json({ ok: true, datos }, { status: estado, headers });
}

export function responderError(
  codigo: CodigoErrorWeb,
  mensaje: string,
  estado: number,
  campos?: Record<string, string>,
): Response {
  const error = campos ? { codigo, mensaje, campos } : { codigo, mensaje };
  return Response.json({ ok: false, error }, { status: estado, headers: CABECERAS });
}

export const noAutorizado = () =>
  responderError("NO_AUTORIZADO", "Tu sesión terminó. Vuelve a ingresar tu contraseña.", 401);

/** Estado HTTP para un error que viene de Apps Script (que siempre responde 200). */
export function estadoParaCodigo(codigo: CodigoErrorWeb): number {
  switch (codigo) {
    case "DATOS_INVALIDOS":
      return 400;
    case "NO_ENCONTRADO":
      return 404;
    case "YA_ENVIADA":
    case "ESTADO_INVALIDO":
      return 409;
    case "CUOTA_AGOTADA":
      return 429;
    case "TIEMPO_AGOTADO":
      return 504;
    default:
      return 502;
  }
}

/**
 * En un POST, el Origin debe existir y apuntar al mismo host que recibe la petición.
 * Bloquea envíos desde otros sitios (CSRF), además de la cookie SameSite=Strict.
 */
export function origenValido(request: Request): boolean {
  const origen = request.headers.get("origin");
  const host = request.headers.get("host");
  if (!origen || !host || origen === "null") return false;
  try {
    return new URL(origen).host === host;
  } catch {
    return false;
  }
}

type Lectura = { ok: true; valor: Datos } | { ok: false; respuesta: Response };

const malFormado = (): Lectura => ({
  ok: false,
  respuesta: responderError("DATOS_INVALIDOS", "No pudimos leer los datos enviados.", 400),
});
const demasiadoGrande = (): Lectura => ({
  ok: false,
  respuesta: responderError("CUERPO_DEMASIADO_GRANDE", "Los datos enviados son demasiado grandes.", 413),
});

/** Lee el cuerpo como objeto JSON sin pasar de `maximo` bytes (también si no hay Content-Length). */
export async function leerJson(request: Request, maximo: number = TAMANO_MAXIMO_CUERPO): Promise<Lectura> {
  const tipo = request.headers.get("content-type") ?? "";
  if (!/^application\/json\s*(;|$)/i.test(tipo)) return malFormado();

  const declarado = Number(request.headers.get("content-length"));
  if (Number.isFinite(declarado) && declarado > maximo) return demasiadoGrande();
  if (!request.body) return malFormado();

  const lector = request.body.getReader();
  const trozos: Uint8Array[] = [];
  let total = 0;
  for (;;) {
    const { done, value } = await lector.read();
    if (done) break;
    total += value.byteLength;
    if (total > maximo) {
      await lector.cancel().catch(() => {});
      return demasiadoGrande();
    }
    trozos.push(value);
  }

  const bytes = new Uint8Array(total);
  let posicion = 0;
  for (const t of trozos) {
    bytes.set(t, posicion);
    posicion += t.byteLength;
  }

  try {
    const valor: unknown = JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(bytes));
    if (typeof valor !== "object" || valor === null || Array.isArray(valor)) return malFormado();
    return { ok: true, valor: valor as Datos };
  } catch {
    return malFormado();
  }
}

/** Primer paso de todo POST: Origin del mismo host (si no, 403) y cuerpo JSON de hasta 100 KB. */
export async function prepararPost(request: Request, maximo: number = TAMANO_MAXIMO_CUERPO): Promise<Lectura> {
  if (!origenValido(request)) {
    return { ok: false, respuesta: responderError("ORIGEN_INVALIDO", "No se permite esta solicitud.", 403) };
  }
  return leerJson(request, maximo);
}
