"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ClockCounterClockwiseIcon, PlusIcon } from "@phosphor-icons/react/ssr";
import { cx } from "@/lib/clases";

/** Clase de los enlaces y del botón Salir del encabezado (DESIGN.md §3). */
export const claseEnlaceEncabezado =
  "inline-flex h-11 shrink-0 items-center gap-1.5 rounded-md px-2 text-sm font-semibold transition-colors duration-150 sm:px-3 sm:text-base";

const DESTINOS = [
  { href: "/cotizaciones/nueva", texto: "Nueva cotización", corto: "Nueva", Icono: PlusIcon },
  { href: "/cotizaciones", texto: "Historial", corto: "Historial", Icono: ClockCounterClockwiseIcon },
] as const;

/** "Nueva cotización" e "Historial". Bajo 640 px: icono + texto corto, para que todo entre en 360 px. */
export function NavegacionApp() {
  const ruta = usePathname();
  return (
    <nav aria-label="Principal" className="flex items-center gap-0.5 sm:gap-1">
      {DESTINOS.map(({ href, texto, corto, Icono }) => {
        const actual = ruta === href;
        return (
          <Link
            key={href}
            href={href}
            aria-current={actual ? "page" : undefined}
            className={cx(
              claseEnlaceEncabezado,
              actual
                ? "text-accent underline decoration-2 underline-offset-[18px]"
                : "text-text-muted hover:bg-surface hover:text-text",
            )}
          >
            <Icono size={20} weight="light" aria-hidden className="sm:hidden" />
            <span className="sm:hidden">{corto}</span>
            <span className="max-sm:hidden">{texto}</span>
          </Link>
        );
      })}
    </nav>
  );
}
