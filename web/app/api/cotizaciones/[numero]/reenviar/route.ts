import type { NextRequest } from "next/server";
import { noAutorizado, prepararPost, responderError } from "@/lib/servidor/api";
import { llamarAppsScript } from "@/lib/servidor/apps-script";
import { responderDeAppsScript, tieneSesion } from "@/lib/servidor/rutas";
import type { ReenvioCotizacion } from "@/lib/tipos";
import { validarConfirmacion, validarNumeroCotizacion } from "@/lib/validacion";

/** Reenviar tarda 3–9 s, como enviar. Apps Script relee el estado bajo candado. */
export const maxDuration = 60;

/**
 * Reenvía una cotización ENVIADA (suma 1 a reenvios): POST { confirmar: true } a
 * /api/cotizaciones/COT-2026-0001/reenviar. Sin confirmar === true → 400 sin llamar a Apps Script.
 */
export async function POST(request: NextRequest, ctx: RouteContext<"/api/cotizaciones/[numero]/reenviar">) {
  if (!(await tieneSesion(request))) return noAutorizado();
  const lectura = await prepararPost(request);
  if (!lectura.ok) return lectura.respuesta;

  const v = validarNumeroCotizacion((await ctx.params).numero);
  if (!v.ok) return responderError("DATOS_INVALIDOS", v.campos.numero, 400, v.campos);
  const c = validarConfirmacion(lectura.valor);
  if (!c.ok) return responderError("DATOS_INVALIDOS", c.campos.confirmar, 400, c.campos);

  const respuesta = await llamarAppsScript<Partial<ReenvioCotizacion>>("cotizacion.reenviar", { numero: v.valor, confirmar: true });
  return responderDeAppsScript("cotizacion.reenviar", respuesta, (d): ReenvioCotizacion | null =>
    d.estado === "ENVIADA" && typeof d.correo === "string" && Number.isSafeInteger(d.reenvios)
      ? {
          numero: v.valor,
          estado: "ENVIADA",
          reenvios: d.reenvios as number,
          ultimo_reenvio_en: typeof d.ultimo_reenvio_en === "string" ? d.ultimo_reenvio_en : "",
          correo: d.correo,
        }
      : null,
  );
}
