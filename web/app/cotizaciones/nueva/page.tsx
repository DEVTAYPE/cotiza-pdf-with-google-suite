import type { Metadata } from "next";
import { FormularioCotizacion } from "./FormularioCotizacion";

export const metadata: Metadata = { title: "Nueva cotización · Cotizador PDF" };

// El título (h1) lo pone FormularioCotizacion: cambia entre formulario, vista previa y enviada.
export default function NuevaCotizacion() {
  return (
    <main className="mx-auto w-full max-w-2xl flex-1 px-4 py-6 md:px-6 md:py-8">
      <FormularioCotizacion />
    </main>
  );
}
