// Token de sesión firmado (cookie cot_sesion).
// Módulo puro: sin JSX, sin enum, sin variables de entorno. Usa Web Crypto.
//
// Formato: base64url(JSON { v: 1, exp }) + "." + base64url(HMAC-SHA256(secreto, parte1))
// `exp` = milisegundos desde epoch en que vence el token.

export const NOMBRE_COOKIE_SESION = "cot_sesion";
export const DURACION_SESION_MS = 7 * 24 * 60 * 60 * 1000;

/** Un token real mide ~80 caracteres; cualquier cosa mucho mayor se rechaza sin procesar. */
const LARGO_MAXIMO = 512;
const BASE64URL = /^[A-Za-z0-9_-]+$/;

const codificador = new TextEncoder();
const decodificador = new TextDecoder("utf-8", { fatal: true });

function aBase64url(bytes: Uint8Array): string {
  let binario = "";
  for (const b of bytes) binario += String.fromCharCode(b);
  return btoa(binario).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function deBase64url(texto: string): Uint8Array | null {
  if (!BASE64URL.test(texto) || texto.length % 4 === 1) return null;
  try {
    const binario = atob(texto.replace(/-/g, "+").replace(/_/g, "/"));
    return Uint8Array.from(binario, (c) => c.charCodeAt(0));
  } catch {
    return null;
  }
}

async function hmac(secreto: string, datos: string): Promise<Uint8Array> {
  const clave = await crypto.subtle.importKey(
    "raw",
    codificador.encode(secreto),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  return new Uint8Array(await crypto.subtle.sign("HMAC", clave, codificador.encode(datos)));
}

/** Compara dos arreglos de bytes sin cortar en la primera diferencia. */
function igualesTiempoConstante(a: Uint8Array, b: Uint8Array): boolean {
  if (a.length !== b.length) return false;
  let diferencia = 0;
  for (let i = 0; i < a.length; i++) diferencia |= a[i] ^ b[i];
  return diferencia === 0;
}

/** Crea un token que vence en `ahoraMs + duracionMs`. */
export async function crearToken(secreto: string, ahoraMs: number, duracionMs: number = DURACION_SESION_MS): Promise<string> {
  if (!secreto) throw new Error("Falta el secreto de sesión.");
  const cuerpo = aBase64url(codificador.encode(JSON.stringify({ v: 1, exp: Math.floor(ahoraMs + duracionMs) })));
  return `${cuerpo}.${aBase64url(await hmac(secreto, cuerpo))}`;
}

/** true solo si el token tiene el formato correcto, la firma coincide y no venció. Nunca lanza. */
export async function verificarToken(secreto: string, token: unknown, ahoraMs: number): Promise<boolean> {
  try {
    if (!secreto || typeof token !== "string" || token.length > LARGO_MAXIMO) return false;
    const partes = token.split(".");
    if (partes.length !== 2) return false;
    const [cuerpo, firmaTexto] = partes;

    const firma = deBase64url(firmaTexto);
    const bytesCuerpo = deBase64url(cuerpo);
    if (!firma || !bytesCuerpo) return false;

    // Primero la firma: no se interpreta nada que no hayamos firmado nosotros.
    if (!igualesTiempoConstante(firma, await hmac(secreto, cuerpo))) return false;

    const datos: unknown = JSON.parse(decodificador.decode(bytesCuerpo));
    if (typeof datos !== "object" || datos === null) return false;
    const { v, exp } = datos as { v?: unknown; exp?: unknown };
    return v === 1 && typeof exp === "number" && Number.isFinite(exp) && ahoraMs < exp;
  } catch {
    return false;
  }
}
