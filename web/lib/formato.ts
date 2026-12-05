// Formatos de presentación (es-PE). Módulo puro: sin JSX, sin enum, sin variables de entorno.
// Los montos siempre viajan como céntimos enteros (ver docs/DATOS.md).

const ZONA_HORARIA = "America/Lima";

const moneda = new Intl.NumberFormat("es-PE", { style: "currency", currency: "PEN" });
const decimal = new Intl.NumberFormat("es-PE", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const fecha = new Intl.DateTimeFormat("es-PE", {
  timeZone: ZONA_HORARIA,
  day: "2-digit",
  month: "2-digit",
  year: "numeric",
});

/** 123450 → "S/ 1,234.50" */
export function formatearMoneda(centimos: number): string {
  return moneda.format(centimos / 100);
}

/** 123450 → "1,234.50" (sin símbolo; para el campo de dinero). */
export function formatearMontoEditable(centimos: number): string {
  return decimal.format(centimos / 100);
}

/** ISO 8601 → "dd/mm/aaaa" en hora de Lima. Devuelve "" si la fecha no es válida. */
export function formatearFecha(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  return fecha.format(d);
}

const fechaHora = new Intl.DateTimeFormat("es-PE", {
  timeZone: ZONA_HORARIA,
  day: "2-digit",
  month: "2-digit",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
});

/** ISO 8601 → "dd/mm/aaaa, hh:mm" (24 h) en hora de Lima. Devuelve "" si la fecha no es válida. */
export function formatearFechaHora(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  return fechaHora.format(d);
}

/**
 * Convierte lo que escribe el usuario en céntimos enteros.
 * Acepta "1250", "1250.5", "1,250.50", "1.250,50", "12,5" y "S/ 12". Devuelve null si no es un monto válido
 * o es negativo. Regla de la coma: si hay coma y punto, el último es el decimal; si solo hay comas,
 * una coma con 1 o 2 dígitos al final es decimal y si no, separa miles.
 */
export function parsearMonto(texto: string): number | null {
  let t = texto.replace(/S\/|\s/gi, "");
  if (t === "" || !/^[0-9.,]+$/.test(t)) return null;

  const ultimaComa = t.lastIndexOf(",");
  const ultimoPunto = t.lastIndexOf(".");
  if (ultimaComa >= 0 && ultimoPunto >= 0) {
    const decimalEsComa = ultimaComa > ultimoPunto;
    t = decimalEsComa ? t.replace(/\./g, "").replace(",", ".") : t.replace(/,/g, "");
  } else if (ultimaComa >= 0) {
    const tras = t.length - ultimaComa - 1;
    const unaSola = t.indexOf(",") === ultimaComa;
    t = unaSola && tras >= 1 && tras <= 2 ? t.replace(",", ".") : t.replace(/,/g, "");
  }

  if (!/^\d+(\.\d+)?$/.test(t)) return null;
  const [enteros, fraccion = ""] = t.split(".");
  if (fraccion.length > 2) return null;
  return Number(enteros) * 100 + Number(fraccion.padEnd(2, "0"));
}
