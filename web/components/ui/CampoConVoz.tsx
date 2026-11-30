"use client";

import { useId } from "react";
import type { ReactNode } from "react";
import { Campo } from "./Campo";
import { BotonMicrofono } from "./BotonMicrofono";
import { agregarDictado, useDictado } from "@/hooks/useDictado";
import type { ErrorDictado } from "@/hooks/useDictado";

const AYUDA_SIN_SOPORTE = "Usa el micrófono de tu teclado para dictar.";

const MENSAJE_ERROR: Record<ErrorDictado, string> = {
  permiso: "Activa el permiso del micrófono en tu navegador.",
  "sin-voz": "No escuchamos nada. Toca el micrófono e inténtalo otra vez.",
  red: "El dictado necesita internet. Revisa tu conexión.",
  otro: "No pudimos usar el micrófono. Inténtalo otra vez.",
};

export type CampoConVozProps = {
  etiqueta: string;
  valor: string;
  onCambio: (valor: string) => void;
  multilinea?: boolean;
  ayuda?: ReactNode;
  error?: ReactNode;
  opcional?: boolean;
  placeholder?: string;
  name?: string;
  disabled?: boolean;
  claseContenedor?: string;
};

/** Campo de texto con dictado por voz (es-PE). Sin soporte, oculta el botón y sugiere el teclado. */
export function CampoConVoz({ etiqueta, valor, onCambio, multilinea, ayuda, error, ...resto }: CampoConVozProps) {
  const idVivo = useId();
  const dictado = useDictado((texto) => onCambio(agregarDictado(valor, texto)));

  const errorVoz = dictado.estado === "error" && dictado.error ? MENSAJE_ERROR[dictado.error] : null;
  const ayudaFinal = !dictado.soportado ? (ayuda ? <>{ayuda} {AYUDA_SIN_SOPORTE}</> : AYUDA_SIN_SOPORTE) : (errorVoz ?? ayuda);
  const anuncio =
    dictado.estado === "escuchando" ? "Escuchando… habla con normalidad." : errorVoz ?? "";

  const boton = (
    <BotonMicrofono
      soportado={dictado.soportado}
      estado={dictado.estado === "escuchando" ? "escuchando" : dictado.error === "permiso" ? "error-permiso" : "inactivo"}
      onIniciar={dictado.iniciar}
      onDetener={dictado.detener}
      campo={etiqueta.toLowerCase()}
      disabled={resto.disabled}
    />
  );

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

  const comunes = {
    ...resto,
    etiqueta,
    error,
    ayuda: ayudaFinal,
    sufijo: dictado.soportado ? boton : undefined,
    debajo,
    value: valor,
  };

  return multilinea ? (
    <Campo {...comunes} tipo="textarea" rows={3} onChange={(e) => onCambio(e.target.value)} />
  ) : (
    <Campo {...comunes} tipo="text" onChange={(e) => onCambio(e.target.value)} />
  );
}
