// Firma HMAC-SHA256 del contrato con Apps Script (ver docs/API.md).
// Módulo puro: sin JSX, sin enum, sin variables de entorno. Usa Web Crypto,
// disponible en Node, en el runtime Edge y en el navegador.

export type CodigoError =
  | "FIRMA_INVALIDA"
  | "PETICION_VENCIDA"
  | "PETICION_REPETIDA"
  | "ACCION_DESCONOCIDA"
  | "DATOS_INVALIDOS"
  | "NO_ENCONTRADO"
  | "YA_ENVIADA"
  | "ESTADO_INVALIDO"
  | "CUOTA_AGOTADA"
  | "ERROR_INTERNO";

export type Accion =
  | "ping"
  | "config.obtener"
  | "catalogo.listar"
  | "clientes.buscar"
  | "clientes.guardar"
  | "cotizacion.generar"
  | "cotizacion.enviar"
  | "cotizacion.reenviar"
  | "cotizacion.anular"
  | "cotizaciones.listar";

export type Datos = Record<string, unknown>;

/** Lo que viaja en el cuerpo del POST. */
export type Sobre = { payload: string; firma: string };

export type RespuestaExito<T = Datos> = { ok: true; datos: T };
export type RespuestaError = {
  ok: false;
  error: { codigo: CodigoError; mensaje: string; campos?: Record<string, string> };
  /**
   * Solo en la web: la respuesta no llegó de Apps Script (demora, red o cuerpo raro).
   * En ese caso la acción pudo ejecutarse igual; quien llama no debe asumir que falló.
   */
  falla?: FallaTransporte;
};
export type FallaTransporte = "tiempo" | "red" | "respuesta";
export type Respuesta<T = Datos> = RespuestaExito<T> | RespuestaError;

const codificador = new TextEncoder();

/** HMAC-SHA256(secreto, payload) en hex minúscula. Firma el string exacto. */
export async function firmar(secreto: string, payload: string): Promise<string> {
  const clave = await crypto.subtle.importKey(
    "raw",
    codificador.encode(secreto),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  const bytes = new Uint8Array(await crypto.subtle.sign("HMAC", clave, codificador.encode(payload)));
  let hex = "";
  for (const b of bytes) hex += b.toString(16).padStart(2, "0");
  return hex;
}

/** Arma el payload (string JSON) que luego se firma. ts y nonce se pueden fijar para pruebas. */
export function armarSobre(
  accion: string,
  datos: Datos = {},
  opciones: { ts?: number; nonce?: string } = {},
): { payload: string } {
  const payload = JSON.stringify({
    accion,
    datos,
    ts: opciones.ts ?? Date.now(),
    nonce: opciones.nonce ?? crypto.randomUUID(),
  });
  return { payload };
}
