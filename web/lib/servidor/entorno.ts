// Lectura de variables de entorno del servidor. Nunca imprime valores.
import "server-only";

export type NombreVariable = "APPS_SCRIPT_URL" | "APPS_SCRIPT_HMAC_SECRETO" | "APP_PASSWORD_HASH" | "SESSION_SECRETO";

/** Largo mínimo de los secretos HMAC (32 caracteres ≈ 128 bits si son aleatorios). */
const LARGO_MINIMO_SECRETO = 32;

export class ErrorConfiguracion extends Error {
  constructor(mensaje: string) {
    super(mensaje);
    this.name = "ErrorConfiguracion";
  }
}

/**
 * Devuelve el valor de la variable o lanza ErrorConfiguracion, después de dejar en el log del
 * servidor qué falta (solo el nombre, nunca el valor). Quien la llama responde un error genérico.
 */
export function variable(nombre: NombreVariable): string {
  const valor = process.env[nombre]?.trim() ?? "";
  let problema = "";
  if (!valor) problema = `Falta la variable de entorno ${nombre}. Cárgala en web/.env.local (local) o en Vercel → Settings → Environment Variables.`;
  else if ((nombre === "SESSION_SECRETO" || nombre === "APPS_SCRIPT_HMAC_SECRETO") && valor.length < LARGO_MINIMO_SECRETO)
    problema = `La variable ${nombre} es demasiado corta: debe tener al menos ${LARGO_MINIMO_SECRETO} caracteres.`;
  else if (nombre === "APPS_SCRIPT_URL" && !/^https:\/\/script\.google\.com\/macros\/s\/[\w-]+\/exec$/.test(valor))
    problema = "La variable APPS_SCRIPT_URL no tiene el formato https://script.google.com/macros/s/<id>/exec.";

  if (problema) {
    console.error(`[configuración] ${problema}`);
    throw new ErrorConfiguracion(problema);
  }
  return valor;
}
