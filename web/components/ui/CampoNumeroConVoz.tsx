"use client";

import { useState } from "react";
import type { FocusEvent, ReactNode } from "react";
import { Campo } from "./Campo";
import { salirDelCampo } from "./CampoConVoz";
import { useCampoVoz } from "./useCampoVoz";

export const MENSAJE_NO_ENTENDIDO = "No entendimos el número. Dilo otra vez o escríbelo.";

export type CampoNumeroConVozProps = {
  etiqueta: string;
  /** Texto tal como se escribió o dictó; quien lo usa lo interpreta (lib/numeros.ts). */
  valor: string;
  onCambio: (valor: string) => void;
  /** Interpreta lo dictado; si devuelve null, el valor no cambia y se avisa. */
  interpretar: (texto: string) => number | null;
  /** Convierte lo dictado y entendido en el texto del campo (p. ej. "80.50"). */
  formatear?: (n: number) => string;
  /** Prefijo fijo dentro del campo, p. ej. "S/". */
  prefijo?: ReactNode;
  ayuda?: ReactNode;
  error?: ReactNode;
  disabled?: boolean;
  onSalir?: () => void;
  claseContenedor?: string;
};

/** Campo numérico (alineado a la derecha, cifras tabulares) que también acepta dictado. */
export function CampoNumeroConVoz({
  etiqueta,
  valor,
  onCambio,
  interpretar,
  formatear = String,
  prefijo,
  ayuda,
  error,
  disabled,
  onSalir,
  claseContenedor,
}: CampoNumeroConVozProps) {
  const [noEntendido, setNoEntendido] = useState(false);
  const voz = useCampoVoz({
    etiqueta,
    ayuda,
    disabled,
    alDictar: (texto) => {
      const n = interpretar(texto);
      setNoEntendido(n === null);
      if (n !== null) {
        onCambio(formatear(n));
        onSalir?.();
      }
    },
  });

  return (
    <Campo
      etiqueta={etiqueta}
      tipo="number"
      autoComplete="off"
      prefijo={prefijo}
      value={valor}
      sufijo={voz.sufijo}
      debajo={voz.debajo}
      ayuda={voz.ayuda}
      error={error ?? (noEntendido ? MENSAJE_NO_ENTENDIDO : undefined)}
      disabled={disabled}
      claseContenedor={claseContenedor}
      onChange={(e) => {
        setNoEntendido(false);
        onCambio(e.target.value);
      }}
      onBlur={(e: FocusEvent<HTMLElement>) => salirDelCampo(e, onSalir)}
    />
  );
}
