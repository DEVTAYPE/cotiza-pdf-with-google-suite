"use client";

import { useState } from "react";
import {
  ArrowsClockwiseIcon,
  CaretLeftIcon,
  CaretRightIcon,
  EyeIcon,
  MagnifyingGlassIcon,
  PaperPlaneTiltIcon,
  ProhibitIcon,
} from "@phosphor-icons/react/ssr";
import { BadgeEstado } from "@/components/ui/Badge";
import type { EstadoCotizacion } from "@/components/ui/Badge";
import { Boton } from "@/components/ui/Boton";
import { Campo } from "@/components/ui/Campo";
import { DialogoConfirmacion } from "@/components/ui/Dialogo";
import { EstadoVacio } from "@/components/ui/EstadoVacio";
import { MenuAcciones } from "@/components/ui/MenuAcciones";
import type { OpcionMenu } from "@/components/ui/MenuAcciones";
import { useToast } from "@/components/ui/Toast";
import { cx } from "@/lib/clases";
import { formatearFecha, formatearMoneda } from "@/lib/formato";
import { HISTORIAL } from "./datos";
import type { CotizacionFicticia } from "./datos";

const FILTROS: Array<[EstadoCotizacion | "TODAS", string]> = [
  ["TODAS", "Todas"],
  ["GENERADA", "Generadas"],
  ["ENVIADA", "Enviadas"],
  ["ANULADA", "Anuladas"],
];

const normalizar = (s: string) =>
  s
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase();

export function DemoHistorial() {
  const toast = useToast();
  const [busqueda, setBusqueda] = useState("");
  const [filtro, setFiltro] = useState<EstadoCotizacion | "TODAS">("TODAS");
  const [porAnular, setPorAnular] = useState<CotizacionFicticia | null>(null);

  const q = normalizar(busqueda.trim());
  const filas = HISTORIAL.filter(
    (c) => (filtro === "TODAS" || c.estado === filtro) && (!q || normalizar(`${c.numero} ${c.cliente}`).includes(q)),
  );

  const acciones = {
    ver: (c: CotizacionFicticia) => toast({ mensaje: `Abriríamos el PDF de ${c.numero}.` }),
    enviar: (c: CotizacionFicticia) => toast({ tono: "exito", mensaje: `Listo. Enviamos la cotización ${c.numero}.` }),
    reenviar: (c: CotizacionFicticia) => toast({ tono: "exito", mensaje: `Reenviamos la cotización ${c.numero}.` }),
    anular: (c: CotizacionFicticia) => setPorAnular(c),
  };

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
        <Campo
          etiqueta="Buscar"
          placeholder="Cliente o número"
          prefijo={<MagnifyingGlassIcon size={20} weight="light" />}
          value={busqueda}
          onChange={(e) => setBusqueda(e.target.value)}
          claseContenedor="md:w-80"
          tipo="search"
        />
        <div role="group" aria-label="Filtrar por estado" className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1">
          {FILTROS.map(([valor, texto]) => (
            <button
              key={valor}
              type="button"
              aria-pressed={filtro === valor}
              onClick={() => setFiltro(valor)}
              className={cx(
                "inline-flex h-11 shrink-0 items-center rounded-md border px-3 text-sm font-medium transition-colors duration-150",
                filtro === valor
                  ? "border-accent bg-accent-soft text-accent"
                  : "border-border bg-surface-elevated text-text-muted hover:bg-surface hover:text-text",
              )}
            >
              {texto}
            </button>
          ))}
        </div>
      </div>

      {filas.length === 0 ? (
        <div className="rounded-lg border border-border bg-surface-elevated">
          <EstadoVacio
            icono={<MagnifyingGlassIcon size={24} weight="light" />}
            titulo="No encontramos cotizaciones con esa búsqueda."
            descripcion="Prueba con otro nombre o número, o quita los filtros."
            accion={
              <Boton variante="secundario" onClick={() => { setBusqueda(""); setFiltro("TODAS"); }}>
                Quitar filtros
              </Boton>
            }
          />
        </div>
      ) : (
        <>
          {/* Móvil: tarjetas */}
          <ul className="flex flex-col gap-3 md:hidden">
            {filas.map((c) => (
              <li key={c.numero} className="relative rounded-lg border border-border bg-surface-elevated p-4 pr-14">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-semibold tabular-nums">{c.numero}</span>
                  <BadgeEstado estado={c.estado} />
                </div>
                <p className="mt-1 truncate text-base text-text">{c.cliente}</p>
                <div className="mt-1 flex items-baseline justify-between gap-2 text-sm">
                  <span className="text-text-muted tabular-nums">{formatearFecha(c.fecha)}</span>
                  <span className="font-semibold tabular-nums">{formatearMoneda(c.total)}</span>
                </div>
                <div className="absolute top-2 right-2">
                  <MenuAcciones etiqueta={`Acciones de ${c.numero}`} opciones={opcionesMenu(c, acciones, true)} />
                </div>
              </li>
            ))}
          </ul>

          {/* Escritorio: tabla densa */}
          <div className="hidden overflow-hidden rounded-lg border border-border md:block">
            <table className="w-full border-collapse text-sm">
              <caption className="sr-only">Historial de cotizaciones</caption>
              <thead className="bg-surface text-xs font-semibold tracking-[0.08em] text-text-muted uppercase">
                <tr>
                  <th scope="col" className="px-4 py-3 text-left">N.º</th>
                  <th scope="col" className="px-4 py-3 text-left">Fecha</th>
                  <th scope="col" className="px-4 py-3 text-left">Cliente</th>
                  <th scope="col" className="px-4 py-3 text-right">Total</th>
                  <th scope="col" className="px-4 py-3 text-left">Estado</th>
                  <th scope="col" className="px-4 py-3 text-right"><span className="sr-only">Acciones</span></th>
                </tr>
              </thead>
              <tbody>
                {filas.map((c) => (
                  <tr key={c.numero} className="border-t border-border bg-surface-elevated transition-colors duration-150 hover:bg-surface">
                    <td className="px-4 py-1 font-semibold tabular-nums">{c.numero}</td>
                    <td className="px-4 py-1 text-text-muted tabular-nums">{formatearFecha(c.fecha)}</td>
                    <td className="max-w-64 truncate px-4 py-1">{c.cliente}</td>
                    <td className="px-4 py-1 text-right font-semibold tabular-nums">{formatearMoneda(c.total)}</td>
                    <td className="px-4 py-1"><BadgeEstado estado={c.estado} /></td>
                    <td className="px-2 py-1">
                      <div className="flex items-center justify-end">
                        <Boton tamano="icono" variante="fantasma" aria-label={`Abrir el PDF de ${c.numero}`} onClick={() => acciones.ver(c)}>
                          <EyeIcon size={20} weight="light" aria-hidden />
                        </Boton>
                        {c.estado === "GENERADA" && (
                          <Boton tamano="icono" variante="fantasma" aria-label={`Enviar ${c.numero}`} onClick={() => acciones.enviar(c)}>
                            <PaperPlaneTiltIcon size={20} weight="light" aria-hidden />
                          </Boton>
                        )}
                        <MenuAcciones etiqueta={`Más acciones de ${c.numero}`} opciones={opcionesMenu(c, acciones, false)} />
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}

      <nav aria-label="Paginación" className="flex items-center justify-between gap-2">
        <Boton variante="secundario" disabled icono={<CaretLeftIcon size={20} weight="light" aria-hidden />}>
          Anterior
        </Boton>
        <span className="text-sm text-text-muted tabular-nums">Página 1 de 1</span>
        <Boton variante="secundario" disabled>
          Siguiente
          <CaretRightIcon size={20} weight="light" aria-hidden />
        </Boton>
      </nav>

      <DialogoConfirmacion
        abierto={porAnular !== null}
        onCerrar={() => setPorAnular(null)}
        titulo={`¿Anular la cotización ${porAnular?.numero ?? ""}?`}
        descripcion="Seguirá en tu historial, pero ya no podrás enviarla."
        textoConfirmar="Anular cotización"
        peligro
        onConfirmar={() => {
          toast({ mensaje: `Anulamos la cotización ${porAnular?.numero}.` });
          setPorAnular(null);
        }}
      />
    </div>
  );
}

type Acciones = Record<"ver" | "enviar" | "reenviar" | "anular", (c: CotizacionFicticia) => void>;

/** Mismas reglas que lib/historial.ts: enviar y anular solo GENERADA; reenviar solo ENVIADA. */
function opcionesMenu(c: CotizacionFicticia, acciones: Acciones, todas: boolean): OpcionMenu[] {
  const icono = (Icono: typeof EyeIcon) => <Icono size={20} weight="light" aria-hidden />;
  const opciones: Array<OpcionMenu | false> = [
    todas && { texto: "Abrir PDF", icono: icono(EyeIcon), onElegir: () => acciones.ver(c) },
    todas && c.estado === "GENERADA" && { texto: "Enviar", icono: icono(PaperPlaneTiltIcon), onElegir: () => acciones.enviar(c) },
    c.estado === "ENVIADA" && { texto: "Reenviar", icono: icono(ArrowsClockwiseIcon), onElegir: () => acciones.reenviar(c) },
    c.estado === "GENERADA" && { texto: "Anular", icono: icono(ProhibitIcon), onElegir: () => acciones.anular(c), peligro: true },
  ];
  return opciones.filter((o): o is OpcionMenu => o !== false);
}
