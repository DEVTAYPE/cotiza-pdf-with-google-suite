import type { NextRequest } from "next/server";
import { noAutorizado } from "@/lib/servidor/api";
import { llamarAppsScript } from "@/lib/servidor/apps-script";
import { responderDeAppsScript, tieneSesion } from "@/lib/servidor/rutas";
import type { ConfigPublica } from "@/lib/tipos";

/** Config pública del negocio (config.obtener). Sin IDs de Drive ni correos internos. */
export async function GET(request: NextRequest) {
  if (!(await tieneSesion(request))) return noAutorizado();

  const respuesta = await llamarAppsScript<Partial<ConfigPublica>>("config.obtener");
  return responderDeAppsScript("config.obtener", respuesta, (d) => {
    const igv = d.igv_porcentaje;
    if (typeof igv !== "number" || !Number.isFinite(igv) || igv < 0 || igv > 100) return null;
    if (typeof d.precios_incluyen_igv !== "boolean") return null;
    return { ...d, igv_porcentaje: igv, precios_incluyen_igv: d.precios_incluyen_igv };
  });
}
