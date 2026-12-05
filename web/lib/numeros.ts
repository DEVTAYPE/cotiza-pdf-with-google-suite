// Interpretación de números escritos o dictados (es-PE). Módulo puro.
// Acepta cifras ("2", "2,5", "2.5", "1,250.50"), con o sin moneda ("80 soles", "S/ 80.50").
// Todavía no convierte palabras ("dos" → null).

/** Quita moneda, espacios y la puntuación final que agrega el reconocedor de voz ("80 soles."). */
function limpiar(texto: string): string {
  return texto
    .toLowerCase()
    .replace(/s\/\.?/g, " ")
    .replace(/\b(?:nuevos\s+)?soles\b|\bsol\b|\bpen\b/g, " ")
    .replace(/\s+/g, "")
    .replace(/[.,;:!?]+$/, "");
}

const RE_ESCAPE = /[.*+?^${}()|[\]\\]/g;

/** "1,250" (miles bien agrupados) → "1250"; si los grupos no son de 3 dígitos, null. */
function quitarMiles(entero: string, separador: string): string | null {
  if (!entero.includes(separador)) return /^\d+$/.test(entero) ? entero : null;
  const s = separador.replace(RE_ESCAPE, "\\$&");
  if (!new RegExp(`^\\d{1,3}(?:${s}\\d{3})+$`).test(entero)) return null;
  return entero.split(separador).join("");
}

/**
 * Separa la parte entera y la decimal. Regla de separadores (la misma de parsearMonto en lib/formato.ts):
 * - coma y punto juntos: el último es el decimal y el otro separa miles;
 * - solo comas: una coma con 1 o 2 dígitos al final es decimal ("2,5"); si no, separa miles ("1,250");
 * - solo puntos: un punto es decimal ("2.5"); varios separan miles ("1.250.000").
 */
function partes(texto: string): { entero: string; fraccion: string } | null {
  const t = limpiar(texto);
  if (!/^\d[\d.,]*$/.test(t)) return null;

  const coma = t.lastIndexOf(",");
  const punto = t.lastIndexOf(".");
  let indiceDecimal = -1;
  let miles = "";

  if (coma >= 0 && punto >= 0) {
    indiceDecimal = Math.max(coma, punto);
    miles = coma > punto ? "." : ",";
  } else if (coma >= 0) {
    const unaSola = t.indexOf(",") === coma;
    const tras = t.length - coma - 1;
    if (unaSola && tras >= 1 && tras <= 2) indiceDecimal = coma;
    else miles = ",";
  } else if (punto >= 0) {
    if (t.indexOf(".") === punto) indiceDecimal = punto;
    else miles = ".";
  }

  const enteroCrudo = indiceDecimal >= 0 ? t.slice(0, indiceDecimal) : t;
  const fraccion = indiceDecimal >= 0 ? t.slice(indiceDecimal + 1) : "";
  if (indiceDecimal >= 0 && !/^\d+$/.test(fraccion)) return null;

  const entero = miles ? quitarMiles(enteroCrudo, miles) : /^\d+$/.test(enteroCrudo) ? enteroCrudo : null;
  if (entero === null) return null;
  return { entero, fraccion };
}

/** Cantidad: "2,5" → 2.5, "80 soles" → 80. Devuelve null si no es un número positivo o cero. */
export function interpretarNumeroDictado(texto: string): number | null {
  const p = partes(texto);
  if (!p) return null;
  const n = Number(p.fraccion ? `${p.entero}.${p.fraccion}` : p.entero);
  return Number.isFinite(n) ? n : null;
}

/** Monto en céntimos enteros, sin coma flotante: "S/ 80.50" → 8050. null si tiene más de 2 decimales. */
export function interpretarMontoDictado(texto: string): number | null {
  const p = partes(texto);
  if (!p || p.fraccion.length > 2) return null;
  const n = Number(p.entero) * 100 + Number(p.fraccion.padEnd(2, "0"));
  return Number.isSafeInteger(n) ? n : null;
}
