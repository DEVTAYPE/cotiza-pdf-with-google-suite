"use client";

import { useRef, useState } from "react";
import { FilePdfIcon, PaperPlaneTiltIcon, PencilSimpleIcon, ProhibitIcon } from "@phosphor-icons/react/ssr";
import { Aviso } from "@/components/ui/Aviso";
import { BadgeEstado } from "@/components/ui/Badge";
import { BloqueTotales } from "@/components/ui/BloqueTotales";
import { Boton } from "@/components/ui/Boton";
import { DialogoConfirmacion } from "@/components/ui/Dialogo";
import { Tarjeta } from "@/components/ui/Tarjeta";
import { mensajeError } from "@/lib/errores";
import { enviarJson } from "@/lib/pedir";
import type { AnulacionCotizacion, CotizacionGenerada, EnvioCotizacion } from "@/lib/tipos";

export type VistaPreviaProps = {
  cotizacion: CotizacionGenerada;
  cliente: { nombre: string; correo: string };
  igvPorcentaje: number;
  preciosIncluyenIgv: boolean;
  /** true si el total del PDF no coincide con el que se veía en el formulario (p. ej. cambió la Config). */
  totalDistinto: boolean;
  onEnviada: (correo: string) => void;
  onAnulada: (motivo: "corregir" | "descartar") => void;
  onNueva: () => void;
};

type Dialogo = "enviar" | "corregir" | "descartar" | null;
type Ocupado = "enviar" | "corregir" | "descartar" | null;

export function VistaPrevia({
  cotizacion,
  cliente,
  igvPorcentaje,
  preciosIncluyenIgv,
  totalDistinto,
  onEnviada,
  onAnulada,
  onNueva,
}: VistaPreviaProps) {
  const { numero } = cotizacion;
  const [dialogo, setDialogo] = useState<Dialogo>(null);
  const [ocupado, setOcupado] = useState<Ocupado>(null);
  const [error, setError] = useState<{ tono: "error" | "advertencia"; texto: string } | null>(null);
  const [yaEnviada, setYaEnviada] = useState(false);
  // Candado síncrono: un doble clic llega antes de que React vuelva a pintar el botón desactivado.
  const enCurso = useRef(false);

  const ruta = (accion: "enviar" | "anular") => `/api/cotizaciones/${encodeURIComponent(numero)}/${accion}`;

  async function ejecutar(accion: Exclude<Ocupado, null>) {
    if (enCurso.current) return;
    enCurso.current = true;
    setOcupado(accion);
    setError(null);

    const r =
      accion === "enviar"
        ? await enviarJson<EnvioCotizacion>(ruta("enviar"), {})
        : await enviarJson<AnulacionCotizacion>(ruta("anular"), {});

    enCurso.current = false;
    setOcupado(null);
    setDialogo(null);
    if (r.ok) {
      if (accion === "enviar") onEnviada((r.datos as EnvioCotizacion).correo || cliente.correo);
      else onAnulada(accion);
      return;
    }
    if (r.error.codigo === "NO_AUTORIZADO") return;
    if (r.error.codigo === "YA_ENVIADA") setYaEnviada(true);
    setError({ tono: r.error.codigo === "CUOTA_AGOTADA" || r.error.codigo === "YA_ENVIADA" ? "advertencia" : "error", texto: mensajeError(r.error.codigo) });
  }

  const cerrarDialogo = () => {
    if (!ocupado) setDialogo(null);
  };

  return (
    <div className="flex flex-col gap-6">
      <Tarjeta como="div">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-lg font-semibold text-text tabular-nums">{numero}</p>
          <BadgeEstado estado={yaEnviada ? "ENVIADA" : "GENERADA"} />
        </div>
        <p className="mt-1 text-base break-words text-text">{cliente.nombre}</p>
        <p className="text-sm break-all text-text-muted">{cliente.correo}</p>
        <BloqueTotales
          className="mt-4"
          subtotal={cotizacion.subtotal}
          igv={cotizacion.igv}
          total={cotizacion.total}
          igvPorcentaje={igvPorcentaje}
          preciosIncluyenIgv={preciosIncluyenIgv}
        />
        {totalDistinto && (
          <Aviso tono="advertencia" className="mt-4">
            El total del PDF es distinto al del formulario: la configuración del IGV cambió mientras cotizabas. Revisa el PDF antes de enviarlo.
          </Aviso>
        )}
      </Tarjeta>

      <section aria-labelledby="titulo-pdf" className="flex flex-col gap-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 id="titulo-pdf" className="text-xs font-semibold tracking-[0.08em] text-text-muted uppercase">
            PDF
          </h2>
          <a
            href={cotizacion.pdf_url}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex h-11 items-center gap-2 rounded-md px-3 text-base font-semibold text-accent transition-colors duration-150 hover:bg-accent-soft"
          >
            <FilePdfIcon size={20} weight="light" aria-hidden />
            Abrir PDF en Drive
          </a>
        </div>
        <iframe
          src={cotizacion.pdf_vista_previa_url}
          title={`Vista previa del PDF de la cotización ${numero}`}
          className="h-[70vh] min-h-120 w-full rounded-lg border border-border bg-surface"
        />
        <p className="text-sm text-text-muted">Si no ves el PDF, ábrelo en Drive. La vista previa necesita tu sesión de Google en este navegador.</p>
      </section>

      {error && (
        <Aviso
          tono={error.tono}
          accion={
            yaEnviada ? (
              <Boton variante="secundario" onClick={onNueva}>
                Nueva cotización
              </Boton>
            ) : undefined
          }
        >
          {error.texto}
        </Aviso>
      )}

      <div className="flex flex-col gap-3 sm:flex-row-reverse sm:items-center sm:justify-start">
        <Boton
          tamano="lg"
          icono={<PaperPlaneTiltIcon size={20} weight="light" aria-hidden />}
          onClick={() => setDialogo("enviar")}
          disabled={ocupado !== null || yaEnviada}
          cargando={ocupado === "enviar"}
          className="w-full sm:w-auto sm:max-w-sm"
        >
          <span className="min-w-0 truncate">Enviar a {cliente.correo}</span>
        </Boton>
        <Boton
          variante="secundario"
          icono={<PencilSimpleIcon size={20} weight="light" aria-hidden />}
          onClick={() => setDialogo("corregir")}
          disabled={ocupado !== null || yaEnviada}
          cargando={ocupado === "corregir"}
          className="w-full sm:w-auto"
        >
          Corregir
        </Boton>
        <Boton
          variante="fantasma"
          icono={<ProhibitIcon size={20} weight="light" aria-hidden />}
          onClick={() => setDialogo("descartar")}
          disabled={ocupado !== null || yaEnviada}
          cargando={ocupado === "descartar"}
          className="w-full sm:mr-auto sm:w-auto"
        >
          Descartar
        </Boton>
      </div>

      <DialogoConfirmacion
        abierto={dialogo === "enviar"}
        onCerrar={cerrarDialogo}
        titulo="¿Enviar la cotización?"
        descripcion={
          <>
            Enviaremos la cotización {numero} con el PDF adjunto a <strong className="font-semibold break-all text-text">{cliente.correo}</strong>.
          </>
        }
        textoConfirmar="Enviar"
        onConfirmar={() => ejecutar("enviar")}
        cargando={ocupado === "enviar"}
      />
      <DialogoConfirmacion
        abierto={dialogo === "corregir"}
        onCerrar={cerrarDialogo}
        titulo="¿Corregir la cotización?"
        descripcion={`Anularemos la cotización ${numero} (seguirá en tu historial) y volverás al formulario con los mismos datos. Al generar de nuevo tendrá otro número.`}
        textoConfirmar="Anular y corregir"
        peligro
        onConfirmar={() => ejecutar("corregir")}
        cargando={ocupado === "corregir"}
      />
      <DialogoConfirmacion
        abierto={dialogo === "descartar"}
        onCerrar={cerrarDialogo}
        titulo="¿Descartar esta cotización?"
        descripcion={`Anularemos la cotización ${numero} (seguirá en tu historial) y empezarás una nueva desde cero.`}
        textoConfirmar="Descartar"
        textoCancelar="Seguir revisando"
        peligro
        onConfirmar={() => ejecutar("descartar")}
        cargando={ocupado === "descartar"}
      />
    </div>
  );
}
