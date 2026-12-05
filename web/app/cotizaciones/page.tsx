import type { Metadata } from "next";
import { Suspense } from "react";
import { CargandoLista } from "@/components/ui/Skeleton";
import { Historial } from "./Historial";

export const metadata: Metadata = { title: "Historial · Cotizador PDF" };

export default function PaginaHistorial() {
  return (
    <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 md:px-6 md:py-8 lg:px-8">
      <h1 className="text-2xl font-semibold text-text md:text-3xl">Historial</h1>
      <p className="mt-1 text-base text-text-muted">Busca tus cotizaciones, ábrelas, envíalas o anúlalas.</p>
      <div className="mt-6">
        {/* Historial lee la URL (useSearchParams): Suspense evita que eso bloquee el resto de la página. */}
        <Suspense fallback={<CargandoLista filas={5} />}>
          <Historial />
        </Suspense>
      </div>
    </main>
  );
}
