"use client";

import { useCallback, useEffect, useState } from "react";
import { pedirApi } from "@/lib/pedir";

export type EstadoRecurso<T> = { tipo: "cargando" } | { tipo: "listo"; datos: T } | { tipo: "error"; mensaje: string };

type Resultado<T> = { url: string; intento: number; estado: EstadoRecurso<T> };

const CARGANDO = { tipo: "cargando" } as const;

/**
 * Carga una ruta GET propia al montar y cada vez que cambia `url`. `reintentar` la vuelve a pedir.
 * Mientras carga una URL nueva se siguen mostrando los datos anteriores (`recargando` = true).
 * `mutar` cambia los datos en memoria (p. ej. una fila tras una acción) sin volver a pedirlos.
 */
export function useRecurso<T>(url: string) {
  const [resultado, setResultado] = useState<Resultado<T> | null>(null);
  const [intento, setIntento] = useState(0);

  useEffect(() => {
    const control = new AbortController();
    pedirApi<T>(url, { signal: control.signal }).then((r) => {
      if (control.signal.aborted) return;
      if (r.ok) setResultado({ url, intento, estado: { tipo: "listo", datos: r.datos } });
      else if (r.error.codigo !== "NO_AUTORIZADO" && r.error.codigo !== "CANCELADA") {
        setResultado({ url, intento, estado: { tipo: "error", mensaje: r.error.mensaje } });
      }
    });
    return () => control.abort();
  }, [url, intento]);

  const reintentar = useCallback(() => setIntento((n) => n + 1), []);

  const mutar = useCallback((cambiar: (datos: T) => T) => {
    setResultado((r) => (r && r.estado.tipo === "listo" ? { ...r, estado: { tipo: "listo", datos: cambiar(r.estado.datos) } } : r));
  }, []);

  const vigente = resultado !== null && resultado.url === url && resultado.intento === intento;
  const anteriorListo = resultado !== null && resultado.estado.tipo === "listo";
  const estado: EstadoRecurso<T> = vigente ? resultado.estado : anteriorListo ? resultado.estado : CARGANDO;

  return { estado, reintentar, mutar, recargando: !vigente && anteriorListo };
}
