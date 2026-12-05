import { cookies } from "next/headers";
import { crearToken, DURACION_SESION_MS, NOMBRE_COOKIE_SESION } from "@/lib/sesion";
import { opcionesCookie } from "@/lib/servidor/acceso";
import { prepararPost, responderError, responderExito } from "@/lib/servidor/api";
import { LARGO_MAXIMO_CONTRASENA, leerHash, verificarContrasena } from "@/lib/servidor/contrasena";
import { ErrorConfiguracion, variable } from "@/lib/servidor/entorno";

/** Pausa ante una contraseña errónea: frena los intentos en serie (el límite real lo pone el firewall de Vercel). */
const ESPERA_ERROR_MS = 800;

const errorConfiguracion = () =>
  responderError("ERROR_INTERNO", "No pudimos iniciar sesión. Inténtalo de nuevo en unos minutos.", 500);

export async function POST(request: Request) {
  const lectura = await prepararPost(request);
  if (!lectura.ok) return lectura.respuesta;

  const { contrasena } = lectura.valor;
  if (typeof contrasena !== "string" || contrasena.length === 0 || contrasena.length > LARGO_MAXIMO_CONTRASENA) {
    return responderError("DATOS_INVALIDOS", "Escribe tu contraseña.", 400, { contrasena: "Escribe tu contraseña." });
  }

  let hash: string;
  let secreto: string;
  try {
    hash = variable("APP_PASSWORD_HASH");
    secreto = variable("SESSION_SECRETO");
  } catch (e) {
    if (e instanceof ErrorConfiguracion) return errorConfiguracion();
    throw e;
  }
  if (!leerHash(hash)) {
    console.error(
      "[configuración] APP_PASSWORD_HASH no tiene el formato scrypt$N$r$p$sal$hash. En web/.env.local cada \"$\" se escribe \"\\$\".",
    );
    return errorConfiguracion();
  }

  if (!(await verificarContrasena(contrasena, hash))) {
    await new Promise((r) => setTimeout(r, ESPERA_ERROR_MS));
    return responderError("NO_AUTORIZADO", "Contraseña incorrecta. Intenta de nuevo.", 401);
  }

  const token = await crearToken(secreto, Date.now(), DURACION_SESION_MS);
  (await cookies()).set(NOMBRE_COOKIE_SESION, token, opcionesCookie());
  return responderExito({});
}
