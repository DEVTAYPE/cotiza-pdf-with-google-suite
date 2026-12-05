import type { Metadata } from "next";
import { FormularioCotizacion } from "./FormularioCotizacion";

export const metadata: Metadata = { title: "Nueva cotización · Cotizador PDF" };

export default function NuevaCotizacion() {
  return (
    <main className="mx-auto w-full max-w-2xl flex-1 px-4 py-6 md:px-6 md:py-8">
      <h1 className="text-2xl font-semibold text-text md:text-3xl">Nueva cotización</h1>
      <p className="mt-1 mb-6 text-base text-text-muted">Elige el cliente, agrega los ítems y genera el PDF.</p>
      <FormularioCotizacion />
    </main>
  );
}
