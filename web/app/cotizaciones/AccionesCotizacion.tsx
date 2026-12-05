"use client";

import { ArrowsClockwiseIcon, EyeIcon, PaperPlaneTiltIcon, ProhibitIcon } from "@phosphor-icons/react/ssr";
import { Boton, claseBoton } from "@/components/ui/Boton";
import { MenuAcciones } from "@/components/ui/MenuAcciones";
import type { OpcionMenu } from "@/components/ui/MenuAcciones";
import { accionesDisponibles } from "@/lib/historial";
import type { ItemHistorial } from "@/lib/tipos";

export type AccionHistorial = "enviar" | "reenviar" | "anular";

export type AccionesCotizacionProps = {
  cotizacion: ItemHistorial;
  /** tabla (≥ 768): Abrir PDF y Enviar a la vista + menú con el resto. tarjeta (móvil): todo en el menú. */
  vista: "tabla" | "tarjeta";
  /** Pide confirmar la acción (el diálogo vive en Historial). */
  onPedir: (accion: AccionHistorial, c: ItemHistorial) => void;
};

/** Hueco del tamaño de un botón-icono: mantiene alineados los botones de todas las filas. */
const Hueco = () => <span className="inline-block size-11 shrink-0" aria-hidden />;

/** Acciones de una cotización según su estado (DESIGN.md §5). */
export function AccionesCotizacion({ cotizacion: c, vista, onPedir }: AccionesCotizacionProps) {
  const a = accionesDisponibles(c);
  const icono = (Icono: typeof EyeIcon) => <Icono size={20} weight="light" aria-hidden />;

  const abrir: OpcionMenu | null = a.abrir ? { texto: "Abrir PDF", icono: icono(EyeIcon), href: c.pdf_url } : null;
  const enviar: OpcionMenu | null = a.enviar ? { texto: "Enviar", icono: icono(PaperPlaneTiltIcon), onElegir: () => onPedir("enviar", c) } : null;
  const reenviar: OpcionMenu | null = a.reenviar
    ? { texto: "Reenviar", icono: icono(ArrowsClockwiseIcon), onElegir: () => onPedir("reenviar", c) }
    : null;
  const anular: OpcionMenu | null = a.anular
    ? { texto: "Anular", icono: icono(ProhibitIcon), onElegir: () => onPedir("anular", c), peligro: true }
    : null;
  const etiqueta = `Acciones de ${c.numero}`;
  const enMenu = (opciones: Array<OpcionMenu | null>) => opciones.filter((o): o is OpcionMenu => o !== null);

  if (vista === "tarjeta") {
    const opciones = enMenu([abrir, enviar, reenviar, anular]);
    return opciones.length ? <MenuAcciones etiqueta={etiqueta} opciones={opciones} /> : null;
  }

  const resto = enMenu([reenviar, anular]);
  return (
    <div className="flex items-center justify-end">
      {a.abrir ? (
        <a
          href={c.pdf_url}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={`Abrir el PDF de ${c.numero}`}
          title="Abrir PDF"
          className={claseBoton({ variante: "fantasma", tamano: "icono" })}
        >
          {icono(EyeIcon)}
        </a>
      ) : (
        <Hueco />
      )}
      {a.enviar ? (
        <Boton tamano="icono" variante="fantasma" aria-label={`Enviar ${c.numero}`} title="Enviar" onClick={() => onPedir("enviar", c)}>
          {icono(PaperPlaneTiltIcon)}
        </Boton>
      ) : (
        <Hueco />
      )}
      {resto.length ? <MenuAcciones etiqueta={`Más acciones de ${c.numero}`} opciones={resto} /> : <Hueco />}
    </div>
  );
}
