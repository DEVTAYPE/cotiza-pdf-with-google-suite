// Hash y verificación de la contraseña del dueño con scrypt (node:crypto). Solo servidor.
// No lee variables de entorno: recibe el hash como parámetro (así se prueba con node --test).
//
// Formato del hash: "scrypt$N$r$p$salBase64$hashBase64"
// Ojo: Next.js expande "$" en .env.local (incluso entre comillas); ahí cada "$" se escribe "\$".

import { randomBytes, scrypt, timingSafeEqual } from "node:crypto";

/** Parámetros por defecto (OWASP): N = 2^17, r = 8, p = 1 → ~128 MB y unos cientos de ms. */
export const PARAMETROS_POR_DEFECTO = { N: 2 ** 17, r: 8, p: 1 } as const;

export const LARGO_MINIMO_CONTRASENA = 20;
export const LARGO_MAXIMO_CONTRASENA = 200;

type Parametros = { N: number; r: number; p: number };
type HashLeido = Parametros & { sal: Buffer; hash: Buffer };

const BASE64 = /^[A-Za-z0-9+/]+={0,2}$/;

function enteroEnRango(texto: string, min: number, max: number): number | null {
  if (!/^\d{1,8}$/.test(texto)) return null;
  const n = Number(texto);
  return n >= min && n <= max ? n : null;
}

function base64(texto: string, minBytes: number, maxBytes: number): Buffer | null {
  if (!BASE64.test(texto)) return null;
  const bytes = Buffer.from(texto, "base64");
  return bytes.length >= minBytes && bytes.length <= maxBytes ? bytes : null;
}

/** Lee y valida el hash. Devuelve null si está mal formado o tiene parámetros fuera de rango. */
export function leerHash(texto: unknown): HashLeido | null {
  if (typeof texto !== "string" || texto.length > 512) return null;
  const partes = texto.split("$");
  if (partes.length !== 6 || partes[0] !== "scrypt") return null;

  const N = enteroEnRango(partes[1], 2 ** 14, 2 ** 20);
  const r = enteroEnRango(partes[2], 1, 32);
  const p = enteroEnRango(partes[3], 1, 16);
  const sal = base64(partes[4], 16, 64);
  const hash = base64(partes[5], 16, 128);
  if (N === null || r === null || p === null || !sal || !hash) return null;
  if ((N & (N - 1)) !== 0) return null; // N debe ser potencia de 2
  return { N, r, p, sal, hash };
}

function derivar(texto: string, sal: Buffer, largo: number, { N, r, p }: Parametros): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    // maxmem por encima de lo que pide scrypt (128 · N · r · p) para que no lo rechace.
    scrypt(texto.normalize("NFKC"), sal, largo, { N, r, p, maxmem: 256 * N * r * p }, (error, clave) =>
      error ? reject(error) : resolve(clave),
    );
  });
}

/** Crea un hash nuevo con sal aleatoria de 16 bytes y clave de 32 bytes. */
export async function crearHash(texto: string, parametros: Parametros = PARAMETROS_POR_DEFECTO): Promise<string> {
  const sal = randomBytes(16);
  const clave = await derivar(texto, sal, 32, parametros);
  return ["scrypt", parametros.N, parametros.r, parametros.p, sal.toString("base64"), clave.toString("base64")].join("$");
}

/** true solo si la contraseña coincide. Un hash mal formado o cualquier fallo devuelve false; nunca lanza. */
export async function verificarContrasena(texto: unknown, hash: unknown): Promise<boolean> {
  try {
    if (typeof texto !== "string" || texto.length === 0 || texto.length > LARGO_MAXIMO_CONTRASENA) return false;
    const leido = leerHash(hash);
    if (!leido) return false;
    const clave = await derivar(texto, leido.sal, leido.hash.length, leido);
    return timingSafeEqual(clave, leido.hash);
  } catch {
    return false;
  }
}
