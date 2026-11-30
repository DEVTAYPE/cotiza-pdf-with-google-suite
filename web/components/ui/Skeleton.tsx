import { cx } from "@/lib/clases";

/** Bloque de carga. El contenedor que lo usa debe llevar aria-busy="true" (ver CargandoLista). */
export function Skeleton({ className }: { className?: string }) {
  return <div aria-hidden className={cx("rounded-sm bg-surface-muted motion-safe:animate-pulse", className)} />;
}

/** Lista de carga con texto oculto para lectores de pantalla. */
export function CargandoLista({ filas = 3, className }: { filas?: number; className?: string }) {
  return (
    <div aria-busy="true" className={cx("flex flex-col gap-3", className)}>
      <span className="sr-only" role="status">
        Cargando…
      </span>
      {Array.from({ length: filas }, (_, i) => (
        <div key={i} className="rounded-lg border border-border bg-surface-elevated p-4">
          <div className="flex items-center justify-between gap-4">
            <Skeleton className="h-4 w-32" />
            <Skeleton className="h-6 w-20" />
          </div>
          <Skeleton className="mt-3 h-4 w-3/4" />
          <Skeleton className="mt-2 h-4 w-1/3" />
        </div>
      ))}
    </div>
  );
}
