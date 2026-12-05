"use client";

import { useCallback, useEffect, useState } from "react";
import { CheckCircleIcon } from "@phosphor-icons/react/ssr";
import { Aviso } from "@/components/ui/Aviso";
import { Badge } from "@/components/ui/Badge";
import { Boton } from "@/components/ui/Boton";
import { Skeleton } from "@/components/ui/Skeleton";
import { formatearFechaHora } from "@/lib/formato";

type Estado = { tipo: "cargando" } | { tipo: "conectado"; hora: string } | { tipo: "error"; mensaje: string };

const MENSAJE_SIN_CONEXION = "No pudimos conectar. Revisa tu internet e inténtalo de nuevo.";

/** Consulta /api/ping. Devuelve null si la sesión terminó (ya redirige a /login). */
async function consultarPing(): Promise<Estado | null> {
  try {
    const respuesta = await fetch("/api/ping", { cache: "no-store" });
    if (respuesta.status === 401) {
      window.location.replace("/login");
      return null;
    }
    const cuerpo = (await respuesta.json()) as
      | { ok: true; datos: { hora: string } }
      | { ok: false; error: { mensaje: string } };
    return cuerpo.ok
      ? { tipo: "conectado", hora: cuerpo.datos.hora }
      : { tipo: "error", mensaje: cuerpo.error.mensaje || MENSAJE_SIN_CONEXION };
  } catch {
    return { tipo: "error", mensaje: MENSAJE_SIN_CONEXION };
  }
}

/** Llama a /api/ping y muestra si hay conexión con Google (Apps Script). */
export function EstadoConexion() {
  const [estado, setEstado] = useState<Estado>({ tipo: "cargando" });

  useEffect(() => {
    let vigente = true;
    consultarPing().then((siguiente) => {
      if (vigente && siguiente) setEstado(siguiente);
    });
    return () => {
      vigente = false;
    };
  }, []);

  const comprobar = useCallback(() => {
    setEstado({ tipo: "cargando" });
    consultarPing().then((siguiente) => {
      if (siguiente) setEstado(siguiente);
    });
  }, []);

  if (estado.tipo === "cargando") {
    return (
      <div aria-busy="true" className="flex flex-col gap-2">
        <span className="sr-only" role="status">
          Comprobando la conexión…
        </span>
        <Skeleton className="h-6 w-28" />
        <Skeleton className="h-4 w-48" />
      </div>
    );
  }

  if (estado.tipo === "error") {
    return (
      <Aviso
        tono="error"
        titulo="Sin conexión"
        accion={
          <Boton variante="secundario" onClick={comprobar}>
            Reintentar
          </Boton>
        }
      >
        {estado.mensaje}
      </Aviso>
    );
  }

  return (
    <div role="status" className="flex flex-col items-start gap-2">
      <Badge tono="exito" icono={<CheckCircleIcon size={16} weight="light" aria-hidden />}>
        Conectado
      </Badge>
      <p className="text-sm text-text-muted">
        Hora de Lima: <span className="tabular-nums text-text">{formatearFechaHora(estado.hora)}</span>
      </p>
    </div>
  );
}
