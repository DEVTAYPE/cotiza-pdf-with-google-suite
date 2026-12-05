"use client";

import { useCallback, useEffect, useState } from "react";
import { pedirApi } from "@/lib/pedir";

export type EstadoRecurso<T> = { tipo: "cargando" } | { tipo: "listo"; datos: T } | { tipo: "error"; mensaje: string };

/** Carga una ruta GET propia al montar. `reintentar` la vuelve a pedir. */
export function useRecurso<T>(url: string) {
  const [estado, setEstado] = useState<EstadoRecurso<T>>({ tipo: "cargando" });
  const [intento, setIntento] = useState(0);

  useEffect(() => {
    const control = new AbortController();
    pedirApi<T>(url, { signal: control.signal }).then((r) => {
      if (control.signal.aborted) return;
      if (r.ok) setEstado({ tipo: "listo", datos: r.datos });
      else if (r.error.codigo !== "NO_AUTORIZADO" && r.error.codigo !== "CANCELADA") setEstado({ tipo: "error", mensaje: r.error.mensaje });
    });
    return () => control.abort();
  }, [url, intento]);

  const reintentar = useCallback(() => {
    setEstado({ tipo: "cargando" });
    setIntento((n) => n + 1);
  }, []);

  return { estado, reintentar };
}
