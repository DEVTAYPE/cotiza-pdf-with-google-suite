"use client";

import { useState } from "react";
import type { ReactNode } from "react";
import { Campo } from "./Campo";
import { formatearMontoEditable, parsearMonto } from "@/lib/formato";

export type CampoDineroProps = {
  etiqueta: ReactNode;
  /** Monto en céntimos; null si está vacío. */
  valor: number | null;
  onCambio: (centimos: number | null) => void;
  ayuda?: ReactNode;
  error?: ReactNode;
  exito?: ReactNode;
  opcional?: boolean;
  disabled?: boolean;
  id?: string;
  name?: string;
  claseContenedor?: string;
};

/** Campo de dinero: "S/" fijo a la izquierda, importe a la derecha con cifras tabulares. */
export function CampoDinero({ valor, onCambio, error, ...resto }: CampoDineroProps) {
  const [texto, setTexto] = useState(valor === null ? "" : formatearMontoEditable(valor));
  const [editando, setEditando] = useState(false);
  const [invalido, setInvalido] = useState(false);

  // Fuera de edición se muestra el valor del padre con 2 decimales; si quedó inválido, lo escrito.
  const mostrado = editando || invalido ? texto : valor === null ? "" : formatearMontoEditable(valor);

  return (
    <Campo
      {...resto}
      tipo="number"
      prefijo="S/"
      autoComplete="off"
      value={mostrado}
      error={error ?? (invalido ? "Escribe un monto válido, por ejemplo 1250.50." : undefined)}
      onFocus={() => {
        setTexto(mostrado);
        setEditando(true);
      }}
      onChange={(e) => {
        setTexto(e.target.value);
        const centimos = parsearMonto(e.target.value);
        if (centimos !== null || e.target.value.trim() === "") onCambio(centimos);
      }}
      onBlur={() => {
        setEditando(false);
        const vacio = texto.trim() === "";
        const centimos = parsearMonto(texto);
        setInvalido(!vacio && centimos === null);
        if (vacio) onCambio(null);
      }}
    />
  );
}
