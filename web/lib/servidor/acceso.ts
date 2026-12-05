// Sesión del dueño en el servidor: verificar la cookie y sus opciones. Lo usan proxy.ts y los Route Handlers.
import "server-only";

import { DURACION_SESION_MS, NOMBRE_COOKIE_SESION, verificarToken } from "../sesion.ts";
import { ErrorConfiguracion, variable } from "./entorno.ts";

export { NOMBRE_COOKIE_SESION };

/** true si la cookie trae un token válido y vigente. Sin SESSION_SECRETO, nadie tiene sesión (queda en el log). */
export async function sesionActiva(valorCookie: string | undefined): Promise<boolean> {
  if (!valorCookie) return false;
  let secreto: string;
  try {
    secreto = variable("SESSION_SECRETO");
  } catch (e) {
    if (e instanceof ErrorConfiguracion) return false;
    throw e;
  }
  return verificarToken(secreto, valorCookie, Date.now());
}

/** Opciones de la cookie cot_sesion. `maxAge` en segundos; 0 la borra. */
export function opcionesCookie(maxAge: number = DURACION_SESION_MS / 1000) {
  return {
    httpOnly: true,
    sameSite: "strict" as const,
    path: "/",
    maxAge,
    secure: process.env.NODE_ENV === "production",
  };
}
