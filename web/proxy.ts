// Puerta de entrada: toda ruta exige la cookie de sesión, salvo el login y los archivos estáticos.
// Sin sesión: las páginas redirigen a /login y /api/* responde 401 JSON.
// Corre en Node.js (Next.js 16). Los Route Handlers vuelven a verificar la sesión por su cuenta.

import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { NOMBRE_COOKIE_SESION, sesionActiva } from "@/lib/servidor/acceso";
import { noAutorizado } from "@/lib/servidor/api";

const RUTAS_PUBLICAS = new Set(["/login", "/api/login"]);

/** Archivos de public/ (por extensión). Nunca aplica a /api/. */
const ARCHIVO_PUBLICO = /\.(?:ico|png|jpe?g|gif|webp|avif|svg|txt|xml|webmanifest|woff2?)$/i;

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const esApi = pathname === "/api" || pathname.startsWith("/api/");

  if (!esApi && ARCHIVO_PUBLICO.test(pathname)) return NextResponse.next();

  const activa = await sesionActiva(request.cookies.get(NOMBRE_COOKIE_SESION)?.value);

  if (RUTAS_PUBLICAS.has(pathname)) {
    // Con sesión vigente, /login no tiene sentido: directo a la portada.
    if (pathname === "/login" && activa) return NextResponse.redirect(new URL("/", request.url));
    return NextResponse.next();
  }

  if (activa) return NextResponse.next();
  if (esApi) return noAutorizado();
  return NextResponse.redirect(new URL("/login", request.url));
}

export const config = {
  // _next/static, _next/image y el favicon no pasan por aquí.
  matcher: ["/((?!_next/static|_next/image|favicon\\.ico$).*)"],
};
