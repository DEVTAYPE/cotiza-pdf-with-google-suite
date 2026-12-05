// Reglas del historial de cotizaciones (docs/API.md, cotizaciones.listar). Módulo puro.

import { mensajeError } from "./errores.ts";
import type { EstadoCotizacion, ItemHistorial, PaginaHistorial } from "./tipos.ts";
import { RE_NUMERO_COTIZACION, validarListado } from "./validacion.ts";
import type { FiltrosListado } from "./validacion.ts";

export const POR_PAGINA_HISTORIAL = 20;
export const FILTROS_POR_DEFECTO: FiltrosListado = { q: "", estado: "", pagina: 1 };

const ESTADOS: readonly string[] = ["GENERANDO", "GENERADA", "ENVIADA", "ANULADA", "ERROR"];

/**
 * Filtros a partir de la URL de la página. Cualquiera puede escribir la URL: cada valor que no sea válido
 * vuelve a su valor por defecto en vez de dar error.
 */
export function leerFiltros(params: { get(nombre: string): string | null }): FiltrosListado {
  const q = validarListado({ q: params.get("q") });
  const estado = validarListado({ estado: params.get("estado") });
  const pagina = validarListado({ pagina: params.get("pagina") });
  return {
    q: q.ok ? q.valor.q : FILTROS_POR_DEFECTO.q,
    estado: estado.ok ? estado.valor.estado : FILTROS_POR_DEFECTO.estado,
    pagina: pagina.ok ? pagina.valor.pagina : FILTROS_POR_DEFECTO.pagina,
  };
}

/** "?q=garcia&estado=ENVIADA&pagina=2", sin los valores por defecto ("" si no hay filtros). */
export function armarConsulta(f: FiltrosListado): string {
  const p = new URLSearchParams();
  if (f.q) p.set("q", f.q);
  if (f.estado) p.set("estado", f.estado);
  if (f.pagina > 1) p.set("pagina", String(f.pagina));
  const texto = p.toString();
  return texto ? `?${texto}` : "";
}

export const hayFiltros = (f: FiltrosListado) => f.q !== "" || f.estado !== "";

export type AccionesDisponibles = { abrir: boolean; enviar: boolean; reenviar: boolean; anular: boolean };

/**
 * Acciones por fila según el estado (docs/API.md, "Estados de una cotización"): enviar y anular solo GENERADA,
 * reenviar solo ENVIADA. Un número sin el formato COT-AAAA-NNNN (p. ej. los datos de prueba) solo deja abrir el PDF.
 */
export function accionesDisponibles(c: Pick<ItemHistorial, "numero" | "estado" | "pdf_url">): AccionesDisponibles {
  const abrir = c.pdf_url !== "";
  if (!RE_NUMERO_COTIZACION.test(c.numero)) return { abrir, enviar: false, reenviar: false, anular: false };
  return { abrir, enviar: c.estado === "GENERADA", reenviar: c.estado === "ENVIADA", anular: c.estado === "GENERADA" };
}

/** Cambia solo la fila de ese número (tras enviar, reenviar o anular), sin recargar la página. */
export function actualizarFila(p: PaginaHistorial, numero: string, cambios: Partial<ItemHistorial>): PaginaHistorial {
  return { ...p, items: p.items.map((c) => (c.numero === numero ? { ...c, ...cambios, numero: c.numero } : c)) };
}

/**
 * Mensaje tras fallar enviar, reenviar o anular desde el historial. Si el estado cambió (ESTADO_INVALIDO) o la
 * cotización no existe, el mensaje de Apps Script explica por qué ("La cotización COT-… está anulada…").
 */
export function mensajeErrorAccion(codigo: string, mensajeServidor: string): string {
  if ((codigo === "ESTADO_INVALIDO" || codigo === "NO_ENCONTRADO") && mensajeServidor) return mensajeServidor;
  return mensajeError(codigo);
}

/** Tras estos errores la fila puede estar desactualizada (o el correo pudo salir): se vuelve a cargar la lista. */
export function debeRecargar(codigo: string): boolean {
  return ["YA_ENVIADA", "ESTADO_INVALIDO", "NO_ENCONTRADO", "TIEMPO_AGOTADO", "SIN_RESPUESTA"].includes(codigo);
}

const esTexto = (v: unknown): v is string => typeof v === "string";
const esEnteroNoNegativo = (v: unknown): v is number => Number.isSafeInteger(v) && (v as number) >= 0;
/** Solo enlaces de Drive: se abren en una pestaña nueva. */
const esUrlDrive = (u: unknown): u is string => esTexto(u) && (u === "" || u.startsWith("https://drive.google.com/"));

/** Revisa y recorta una fila que llegó de Apps Script; null si no tiene la forma del contrato. */
export function leerItemHistorial(v: unknown): ItemHistorial | null {
  if (typeof v !== "object" || v === null) return null;
  const o = v as Record<string, unknown>;
  if (!esTexto(o.numero) || o.numero === "" || !esTexto(o.estado) || !ESTADOS.includes(o.estado)) return null;
  if (!esTexto(o.fecha) || !esTexto(o.cliente_nombre) || !esTexto(o.cliente_correo) || !esTexto(o.enviada_en)) return null;
  if (!Number.isSafeInteger(o.total) || !esEnteroNoNegativo(o.reenvios) || !esUrlDrive(o.pdf_url)) return null;
  return {
    numero: o.numero,
    fecha: o.fecha,
    cliente_nombre: o.cliente_nombre,
    cliente_correo: o.cliente_correo,
    total: o.total as number,
    estado: o.estado as EstadoCotizacion,
    pdf_url: o.pdf_url,
    enviada_en: o.enviada_en,
    reenvios: o.reenvios,
  };
}

/** Respuesta de cotizaciones.listar → PaginaHistorial; descarta filas con forma inválida. null si no es una página. */
export function leerPaginaHistorial(d: unknown): PaginaHistorial | null {
  if (typeof d !== "object" || d === null) return null;
  const o = d as Record<string, unknown>;
  if (!Array.isArray(o.items) || !esEnteroNoNegativo(o.total) || !esEnteroNoNegativo(o.pagina) || !esEnteroNoNegativo(o.paginas)) {
    return null;
  }
  if (o.pagina < 1 || o.paginas < 1) return null;
  const items = o.items.map(leerItemHistorial).filter((c): c is ItemHistorial => c !== null);
  return { items, total: o.total, pagina: o.pagina, paginas: o.paginas };
}
