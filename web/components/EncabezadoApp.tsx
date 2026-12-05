import { Logo } from "./Logo";
import { BotonCerrarSesion } from "./BotonCerrarSesion";

/** Encabezado de la app (DESIGN.md §3): 56 px, logo a la izquierda y "Cerrar sesión" a la derecha. */
export function EncabezadoApp() {
  return (
    <header className="h-14 shrink-0 border-b border-border bg-surface-elevated">
      <div className="mx-auto flex h-full max-w-2xl items-center justify-between gap-2 px-4 md:px-6">
        <Logo variante="encabezado" />
        {/* Menos relleno en móvil: a 360 px el logo y el botón entran sin desbordar. */}
        <BotonCerrarSesion className="max-sm:-mr-2 max-sm:px-2" />
      </div>
    </header>
  );
}
