import type { NextRequest } from "next/server";
import { noAutorizado, prepararPost, responderError } from "@/lib/servidor/api";
import { llamarAppsScript } from "@/lib/servidor/apps-script";
import { responderDeAppsScript, tieneSesion } from "@/lib/servidor/rutas";
import type { EnvioCotizacion } from "@/lib/tipos";
import { validarNumeroCotizacion } from "@/lib/validacion";

/** Enviar tarda 3–9 s. Apps Script relee el estado bajo candado: dos clics no mandan dos correos. */
export const maxDuration = 60;

/** Envía la cotización por correo con el PDF adjunto: POST {} a /api/cotizaciones/COT-2026-0001/enviar. */
export async function POST(request: NextRequest, ctx: RouteContext<"/api/cotizaciones/[numero]/enviar">) {
  if (!(await tieneSesion(request))) return noAutorizado();
  const lectura = await prepararPost(request);
  if (!lectura.ok) return lectura.respuesta;

  const v = validarNumeroCotizacion((await ctx.params).numero);
  if (!v.ok) return responderError("DATOS_INVALIDOS", v.campos.numero, 400, v.campos);

  const respuesta = await llamarAppsScript<Partial<EnvioCotizacion>>("cotizacion.enviar", { numero: v.valor });
  return responderDeAppsScript("cotizacion.enviar", respuesta, (d): EnvioCotizacion | null =>
    d.estado === "ENVIADA" && typeof d.correo === "string"
      ? { numero: v.valor, estado: "ENVIADA", enviada_en: typeof d.enviada_en === "string" ? d.enviada_en : "", correo: d.correo }
      : null,
  );
}
