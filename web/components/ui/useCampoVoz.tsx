"use client";

import { useId } from "react";
import type { ReactNode } from "react";
import { BotonMicrofono } from "./BotonMicrofono";
import { useDictado } from "@/hooks/useDictado";
import type { ErrorDictado } from "@/hooks/useDictado";

export const AYUDA_SIN_SOPORTE = "Usa el micrófono de tu teclado para dictar.";

const MENSAJE_ERROR: Record<ErrorDictado, string> = {
  permiso: "Activa el permiso del micrófono en tu navegador.",
  "sin-voz": "No escuchamos nada. Toca el micrófono e inténtalo otra vez.",
  red: "El dictado necesita internet. Revisa tu conexión.",
  otro: "No pudimos usar el micrófono. Inténtalo otra vez.",
};

export type OpcionesCampoVoz = {
  /** Nombre del campo, para el aria-label del micrófono ("Dictar descripción"). */
  etiqueta: string;
  /** Recibe el texto final reconocido. */
  alDictar: (texto: string) => void;
  ayuda?: ReactNode;
  disabled?: boolean;
};

/**
 * Piezas de un campo con dictado (DESIGN.md §4): el micrófono para el `sufijo`, la ayuda final
 * (con el error del micrófono o la sugerencia del teclado) y lo que va `debajo` (texto parcial y aria-live).
 * Lo usan CampoConVoz, CampoNumeroConVoz y el Autocompletar con dictado.
 */
export function useCampoVoz({ etiqueta, alDictar, ayuda, disabled }: OpcionesCampoVoz) {
  const idVivo = useId();
  const dictado = useDictado(alDictar);

  const errorVoz = dictado.estado === "error" && dictado.error ? MENSAJE_ERROR[dictado.error] : null;
  const ayudaFinal: ReactNode = !dictado.soportado
    ? ayuda
      ? <>{ayuda} {AYUDA_SIN_SOPORTE}</>
      : AYUDA_SIN_SOPORTE
    : (errorVoz ?? ayuda);
  const anuncio = dictado.estado === "escuchando" ? "Escuchando… habla con normalidad." : (errorVoz ?? "");

  const sufijo = dictado.soportado ? (
    <BotonMicrofono
      soportado
      estado={dictado.estado === "escuchando" ? "escuchando" : dictado.error === "permiso" ? "error-permiso" : "inactivo"}
      onIniciar={dictado.iniciar}
      onDetener={dictado.detener}
      campo={etiqueta.toLowerCase()}
      disabled={disabled}
    />
  ) : undefined;

  const debajo = (
    <>
      {dictado.estado === "escuchando" && (
        <p className="mt-1.5 text-sm text-text-muted italic" aria-hidden>
          {dictado.parcial ? `“${dictado.parcial}”` : "Escuchando…"}
        </p>
      )}
      <p id={idVivo} className="sr-only" aria-live="polite">
        {anuncio}
      </p>
    </>
  );

  return { sufijo, ayuda: ayudaFinal, debajo };
}
