"use client";

import { useState } from "react";
import { SignOutIcon, SpinnerGapIcon } from "@phosphor-icons/react/ssr";
import { cx } from "@/lib/clases";
import { claseEnlaceEncabezado } from "./NavegacionApp";

/** "Cerrar sesión" del encabezado ("Salir" bajo 640 px), con el mismo aspecto que los enlaces de navegación. */
export function BotonCerrarSesion({ className }: { className?: string }) {
  const [saliendo, setSaliendo] = useState(false);

  async function salir() {
    setSaliendo(true);
    try {
      await fetch("/api/logout", { method: "POST", cache: "no-store" });
    } catch {
      // Sin red igual vamos al login; la cookie vence sola a los 7 días.
    }
    window.location.replace("/login");
  }

  return (
    <button
      type="button"
      onClick={salir}
      disabled={saliendo}
      aria-busy={saliendo || undefined}
      className={cx(claseEnlaceEncabezado, "text-accent hover:bg-accent-soft disabled:cursor-not-allowed disabled:opacity-50", className)}
    >
      {saliendo ? (
        <SpinnerGapIcon size={20} weight="light" aria-hidden className="motion-safe:animate-spin" />
      ) : (
        <SignOutIcon size={20} weight="light" aria-hidden />
      )}
      <span className="sm:hidden">Salir</span>
      <span className="max-sm:hidden">Cerrar sesión</span>
    </button>
  );
}
