import { Logo } from "./Logo";
import { BotonCerrarSesion } from "./BotonCerrarSesion";
import { NavegacionApp } from "./NavegacionApp";

/**
 * Encabezado de la app (DESIGN.md §3): 56 px, logo a la izquierda; a la derecha "Nueva cotización",
 * "Historial" y "Cerrar sesión". Bajo 640 px el logo queda solo con el símbolo y los textos se acortan.
 */
export function EncabezadoApp() {
  return (
    <header className="h-14 shrink-0 border-b border-border bg-surface-elevated">
      <div className="mx-auto flex h-full max-w-6xl items-center justify-between gap-2 px-4 md:px-6 lg:px-8">
        <Logo variante="encabezado" compacto />
        <div className="flex items-center gap-0.5 max-sm:-mr-2 sm:gap-1">
          <NavegacionApp />
          <BotonCerrarSesion />
        </div>
      </div>
    </header>
  );
}
