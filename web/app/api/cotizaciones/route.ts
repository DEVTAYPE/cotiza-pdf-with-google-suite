import type { NextRequest } from "next/server";
import { noAutorizado, prepararPost, responderError } from "@/lib/servidor/api";
import { llamarAppsScript } from "@/lib/servidor/apps-script";
import { responderDeAppsScript, tieneSesion } from "@/lib/servidor/rutas";
import { leerPaginaHistorial, POR_PAGINA_HISTORIAL } from "@/lib/historial";
import type { CotizacionGenerada, EstadoCotizacion } from "@/lib/tipos";
import { RE_NUMERO_COTIZACION, validarGenerar, validarListado } from "@/lib/validacion";

/** Generar tarda 10–15 s. Vercel corta a los 60 s; a Apps Script se le dan 55 s para responder antes. */
export const maxDuration = 60;
const ESPERA_APPS_SCRIPT_MS = 55_000;
/** Listar tarda 1–3 s; si Google se demora, mejor avisar pronto que dejar la pantalla esperando. */
const ESPERA_LISTAR_MS = 20_000;

const ESTADOS: readonly string[] = ["GENERANDO", "GENERADA", "ENVIADA", "ANULADA", "ERROR"];
/** Solo enlaces de Drive: el iframe de la vista previa solo puede cargar drive.google.com (CSP). */
const esUrlDrive = (u: unknown): u is string => typeof u === "string" && (u === "" || u.startsWith("https://drive.google.com/"));
const esCentimos = (n: unknown): n is number => Number.isSafeInteger(n);

/** Historial: GET /api/cotizaciones?q=&estado=&pagina= (20 por página, la más reciente primero). */
export async function GET(request: NextRequest) {
  if (!(await tieneSesion(request))) return noAutorizado();

  const p = request.nextUrl.searchParams;
  const v = validarListado({ q: p.get("q"), estado: p.get("estado"), pagina: p.get("pagina") });
  if (!v.ok) return responderError("DATOS_INVALIDOS", "Revisa la búsqueda y los filtros.", 400, v.campos);

  const respuesta = await llamarAppsScript("cotizaciones.listar", { ...v.valor, por_pagina: POR_PAGINA_HISTORIAL }, ESPERA_LISTAR_MS);
  return responderDeAppsScript("cotizaciones.listar", respuesta, leerPaginaHistorial);
}

/** Genera la cotización y su PDF: POST { cliente, items, notas?, idempotencia }. */
export async function POST(request: NextRequest) {
  if (!(await tieneSesion(request))) return noAutorizado();
  const lectura = await prepararPost(request);
  if (!lectura.ok) return lectura.respuesta;

  const v = validarGenerar(lectura.valor);
  if (!v.ok) return responderError("DATOS_INVALIDOS", "Revisa los datos de la cotización.", 400, v.campos);

  const respuesta = await llamarAppsScript<Partial<CotizacionGenerada>>("cotizacion.generar", v.valor, ESPERA_APPS_SCRIPT_MS);
  return responderDeAppsScript("cotizacion.generar", respuesta, (d): CotizacionGenerada | null => {
    if (typeof d.numero !== "string" || !RE_NUMERO_COTIZACION.test(d.numero)) return null;
    if (typeof d.estado !== "string" || !ESTADOS.includes(d.estado)) return null;
    if (!esCentimos(d.subtotal) || !esCentimos(d.igv) || !esCentimos(d.total)) return null;
    if (!esUrlDrive(d.pdf_url) || !esUrlDrive(d.pdf_vista_previa_url)) return null;
    return {
      numero: d.numero,
      estado: d.estado as EstadoCotizacion,
      subtotal: d.subtotal,
      igv: d.igv,
      total: d.total,
      pdf_url: d.pdf_url,
      pdf_vista_previa_url: d.pdf_vista_previa_url,
    };
  });
}
