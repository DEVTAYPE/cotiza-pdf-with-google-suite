// Borrador del formulario en localStorage (solo en este navegador). Toda lectura y escritura va con
// try/catch: en modo privado o con el almacenamiento bloqueado, el formulario funciona igual, sin borrador.

import { estaVacio, normalizarFormulario } from "@/lib/formulario";
import type { EstadoFormulario } from "@/lib/formulario";

const CLAVE = "cotizador:borrador:v1";

export type Borrador = { guardadoEn: string; formulario: EstadoFormulario };

export function leerBorrador(): Borrador | null {
  try {
    const crudo = window.localStorage.getItem(CLAVE);
    if (!crudo) return null;
    const v = JSON.parse(crudo) as { guardadoEn?: unknown; formulario?: unknown };
    const formulario = normalizarFormulario(v.formulario);
    if (!formulario || estaVacio(formulario)) return null;
    return { guardadoEn: typeof v.guardadoEn === "string" ? v.guardadoEn : "", formulario };
  } catch {
    return null;
  }
}

/** Guarda el formulario; si quedó vacío, borra el borrador. */
export function guardarBorrador(formulario: EstadoFormulario): void {
  try {
    if (estaVacio(formulario)) window.localStorage.removeItem(CLAVE);
    else window.localStorage.setItem(CLAVE, JSON.stringify({ guardadoEn: new Date().toISOString(), formulario }));
  } catch {
    // Sin almacenamiento disponible: se sigue sin borrador.
  }
}

export function borrarBorrador(): void {
  try {
    window.localStorage.removeItem(CLAVE);
  } catch {
    // Nada que hacer.
  }
}
