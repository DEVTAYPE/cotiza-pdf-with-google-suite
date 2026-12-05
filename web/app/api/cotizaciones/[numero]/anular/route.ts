import type { NextRequest } from "next/server";
import { noAutorizado, prepararPost, responderError } from "@/lib/servidor/api";
import { llamarAppsScript } from "@/lib/servidor/apps-script";
import { responderDeAppsScript, tieneSesion } from "@/lib/servidor/rutas";
import type { AnulacionCotizacion } from "@/lib/tipos";
import { validarNumeroCotizacion } from "@/lib/validacion";

export const maxDuration = 60;

/** Anula una cotización GENERADA (el PDF se conserva): POST {} a /api/cotizaciones/COT-2026-0001/anular. */
export async function POST(request: NextRequest, ctx: RouteContext<"/api/cotizaciones/[numero]/anular">) {
  if (!(await tieneSesion(request))) return noAutorizado();
  const lectura = await prepararPost(request);
  if (!lectura.ok) return lectura.respuesta;

  const v = validarNumeroCotizacion((await ctx.params).numero);
  if (!v.ok) return responderError("DATOS_INVALIDOS", v.campos.numero, 400, v.campos);

  const respuesta = await llamarAppsScript<Partial<AnulacionCotizacion>>("cotizacion.anular", { numero: v.valor });
  return responderDeAppsScript("cotizacion.anular", respuesta, (d): AnulacionCotizacion | null =>
    d.estado === "ANULADA" ? { numero: v.valor, estado: "ANULADA" } : null,
  );
}
