"use client";

import type { FocusEvent, ReactNode } from "react";
import { Campo } from "./Campo";
import { useCampoVoz } from "./useCampoVoz";
import { agregarDictado } from "@/hooks/useDictado";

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
  autoFocus?: boolean;
  /** Al salir del campo. No se llama si el foco pasa al micrófono del mismo campo. */
  onSalir?: () => void;
  claseContenedor?: string;
};

/** Llama a `alSalir` salvo que el foco se quede dentro del mismo campo (p. ej. en su micrófono). */
export function salirDelCampo(e: FocusEvent<HTMLElement>, alSalir?: () => void) {
  const destino = e.relatedTarget;
  if (destino instanceof Node && e.currentTarget.parentElement?.contains(destino)) return;
  alSalir?.();
}

/** Campo de texto con dictado por voz (es-PE). Sin soporte, oculta el botón y sugiere el teclado. */
export function CampoConVoz({ etiqueta, valor, onCambio, multilinea, ayuda, error, onSalir, ...resto }: CampoConVozProps) {
  const voz = useCampoVoz({
    etiqueta,
    ayuda,
    disabled: resto.disabled,
    alDictar: (texto) => onCambio(agregarDictado(valor, texto)),
  });

  const comunes = { ...resto, ...voz, etiqueta, error, value: valor, onBlur: (e: FocusEvent<HTMLElement>) => salirDelCampo(e, onSalir) };

  return multilinea ? (
    <Campo {...comunes} tipo="textarea" rows={3} onChange={(e) => onCambio(e.target.value)} />
  ) : (
    <Campo {...comunes} tipo="text" onChange={(e) => onCambio(e.target.value)} />
  );
}
