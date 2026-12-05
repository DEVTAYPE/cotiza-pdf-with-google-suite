import { cookies } from "next/headers";
import { NOMBRE_COOKIE_SESION, opcionesCookie } from "@/lib/servidor/acceso";
import { origenValido, responderError, responderExito } from "@/lib/servidor/api";

export async function POST(request: Request) {
  if (!origenValido(request)) return responderError("ORIGEN_INVALIDO", "No se permite esta solicitud.", 403);
  // Mismos atributos que al crearla y Max-Age=0: el navegador la borra.
  (await cookies()).set(NOMBRE_COOKIE_SESION, "", opcionesCookie(0));
  return responderExito({});
}
