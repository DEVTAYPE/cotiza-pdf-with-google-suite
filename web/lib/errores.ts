// Textos para el usuario según el código de error, y reglas de reintento. Módulo puro.

export const MENSAJES_ERROR = {
  YA_ENVIADA: "Esta cotización ya fue enviada.",
  CUOTA_AGOTADA: "Llegaste al límite diario de correos de Gmail. La cotización quedó guardada; envíala mañana.",
  TIEMPO_AGOTADO: "Google tardó demasiado. Revisa la hoja antes de reintentar.",
  SIN_CONEXION: "No pudimos conectar. Revisa tu internet e inténtalo de nuevo.",
  GENERICO: "Algo salió mal. Inténtalo de nuevo en unos minutos.",
} as const;

/** Mensaje para mostrar. Solo estos códigos tienen texto propio; el resto usa el genérico. */
export function mensajeError(codigo: string): string {
  switch (codigo) {
    case "YA_ENVIADA":
    case "CUOTA_AGOTADA":
    case "TIEMPO_AGOTADO":
    case "SIN_CONEXION":
      return MENSAJES_ERROR[codigo];
    default:
      return MENSAJES_ERROR.GENERICO;
  }
}

/**
 * Sin respuesta de Google (demora o red), la cotización pudo crearse: se reintenta con la misma clave
 * de idempotencia y Apps Script devuelve la misma. Si Google respondió con un error, no quedó ninguna
 * GENERADA con esa clave (y si quedó en ERROR, Apps Script exige otra): se usa una clave nueva.
 */
export function debeCambiarClave(codigo: string): boolean {
  return !["TIEMPO_AGOTADO", "SIN_RESPUESTA", "SIN_CONEXION", "CANCELADA", "NO_AUTORIZADO"].includes(codigo);
}

/** UUID v4 con crypto.getRandomValues (crypto.randomUUID solo existe en HTTPS o localhost). */
export function nuevaClaveIdempotencia(): string {
  if (typeof crypto.randomUUID === "function") {
    try {
      return crypto.randomUUID();
    } catch {
      // Contexto no seguro: se arma a mano.
    }
  }
  const b = crypto.getRandomValues(new Uint8Array(16));
  b[6] = (b[6] & 0x0f) | 0x40;
  b[8] = (b[8] & 0x3f) | 0x80;
  const h = Array.from(b, (x) => x.toString(16).padStart(2, "0")).join("");
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20)}`;
}
