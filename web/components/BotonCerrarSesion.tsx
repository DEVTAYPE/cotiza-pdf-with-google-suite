"use client";

import { useState } from "react";
import { SignOutIcon } from "@phosphor-icons/react/ssr";
import { Boton } from "@/components/ui/Boton";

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
    <Boton
      variante="fantasma"
      icono={<SignOutIcon size={20} weight="light" aria-hidden />}
      cargando={saliendo}
      onClick={salir}
      className={className}
    >
      Cerrar sesión
    </Boton>
  );
}
