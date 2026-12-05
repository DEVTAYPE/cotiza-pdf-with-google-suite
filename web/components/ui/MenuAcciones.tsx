"use client";

import { useId, useRef, useState } from "react";
import type { ReactNode } from "react";
import { DotsThreeVerticalIcon } from "@phosphor-icons/react/ssr";
import { Boton } from "./Boton";
import { cx } from "@/lib/clases";

export type OpcionMenu = {
  texto: string;
  /** Icono de 20 px con aria-hidden. */
  icono: ReactNode;
  peligro?: boolean;
} & ({ onElegir: () => void; href?: never } | { href: string; onElegir?: never });

const claseOpcion = (peligro?: boolean) =>
  cx(
    "flex min-h-11 w-full items-center gap-3 px-3 text-left text-sm transition-colors duration-150",
    peligro ? "text-error hover:bg-error-soft" : "text-text hover:bg-surface",
  );

/**
 * Menú de acciones por fila (DESIGN.md §5): botón de 44 px con DotsThreeVertical y una lista de botones
 * (patrón disclosure). Escape cierra y devuelve el foco al botón; salir con Tab también cierra.
 * Una opción con `href` es un enlace que abre en otra pestaña (p. ej. el PDF en Drive).
 */
export function MenuAcciones({ etiqueta, opciones, className }: { etiqueta: string; opciones: OpcionMenu[]; className?: string }) {
  const [abierto, setAbierto] = useState(false);
  const id = useId();
  const boton = useRef<HTMLButtonElement>(null);

  if (opciones.length === 0) return null;

  return (
    <div
      className={cx("relative", className)}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget)) setAbierto(false);
      }}
      onKeyDown={(e) => {
        if (e.key === "Escape" && abierto) {
          e.stopPropagation();
          setAbierto(false);
          boton.current?.focus();
        }
      }}
    >
      <Boton
        ref={boton}
        tamano="icono"
        variante="fantasma"
        aria-label={etiqueta}
        aria-expanded={abierto}
        aria-controls={id}
        onClick={() => setAbierto((a) => !a)}
      >
        <DotsThreeVerticalIcon size={20} weight="light" aria-hidden />
      </Boton>
      <ul
        id={id}
        className={cx(
          "absolute top-full right-0 z-20 mt-1 min-w-48 rounded-lg border border-border bg-surface-elevated py-1 shadow-menu",
          "motion-safe:animate-aparecer",
          !abierto && "hidden",
        )}
      >
        {opciones.map((o) => (
          <li key={o.texto}>
            {o.href !== undefined ? (
              <a href={o.href} target="_blank" rel="noopener noreferrer" onClick={() => setAbierto(false)} className={claseOpcion(o.peligro)}>
                {o.icono}
                {o.texto}
              </a>
            ) : (
              <button
                type="button"
                onClick={() => {
                  setAbierto(false);
                  o.onElegir();
                }}
                className={claseOpcion(o.peligro)}
              >
                {o.icono}
                {o.texto}
              </button>
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}
