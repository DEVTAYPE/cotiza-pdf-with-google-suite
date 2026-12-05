"use client";

import { useCallback, useEffect, useMemo, useState, useSyncExternalStore } from "react";
import { FilePdfIcon, ListBulletsIcon, NotePencilIcon } from "@phosphor-icons/react/ssr";
import { Aviso } from "@/components/ui/Aviso";
import { BloqueTotales } from "@/components/ui/BloqueTotales";
import { Boton } from "@/components/ui/Boton";
import { CampoConVoz } from "@/components/ui/CampoConVoz";
import { Skeleton } from "@/components/ui/Skeleton";
import { Tarjeta } from "@/components/ui/Tarjeta";
import { useToast } from "@/components/ui/Toast";
import { useRecurso } from "@/hooks/useRecurso";
import { formatearFechaHora } from "@/lib/formato";
import { analizarFormulario, clavesDelFormulario, formularioVacio } from "@/lib/formulario";
import type { EstadoFormulario } from "@/lib/formulario";
import type { ConfigPublica, ProductoCatalogo } from "@/lib/tipos";
import { MAX_NOTAS } from "@/lib/validacion";
import { guardarBorrador, leerBorrador, borrarBorrador } from "./borrador";
import type { Borrador } from "./borrador";
import { SeccionCliente } from "./SeccionCliente";
import { SeccionItems } from "./SeccionItems";

const ESPERA_BORRADOR_MS = 500;

const suscribirNada = () => () => {};

/**
 * El formulario se monta solo en el navegador: lee el borrador de localStorage al iniciar
 * sin desajustes de hidratación. En el servidor se ve un esqueleto.
 */
export function FormularioCotizacion() {
  const enNavegador = useSyncExternalStore(
    suscribirNada,
    () => true,
    () => false,
  );
  return enNavegador ? <Formulario /> : <EsqueletoFormulario />;
}

function EsqueletoFormulario() {
  return (
    <div aria-busy="true" className="flex flex-col gap-6">
      <span className="sr-only" role="status">
        Cargando…
      </span>
      <Skeleton className="h-40 w-full" />
      <Skeleton className="h-64 w-full" />
    </div>
  );
}

function Formulario() {
  const toast = useToast();
  const [borradorPendiente, setBorradorPendiente] = useState<Borrador | null>(leerBorrador);
  const [formulario, setFormulario] = useState<EstadoFormulario>(formularioVacio);
  const [tocados, setTocados] = useState<ReadonlySet<string>>(() => new Set());
  const config = useRecurso<ConfigPublica>("/api/config");
  const catalogo = useRecurso<{ items: ProductoCatalogo[] }>("/api/catalogo");

  // Borrador: se guarda 500 ms después del último cambio. Mientras haya uno sin decidir, no se pisa.
  useEffect(() => {
    if (borradorPendiente) return;
    const espera = setTimeout(() => guardarBorrador(formulario), ESPERA_BORRADOR_MS);
    return () => clearTimeout(espera);
  }, [formulario, borradorPendiente]);

  const igv = config.estado.tipo === "listo" ? config.estado.datos : null;
  const analisis = useMemo(
    () => analizarFormulario(formulario, igv?.igv_porcentaje ?? 0, igv?.precios_incluyen_igv ?? false),
    [formulario, igv],
  );

  const tocar = useCallback((...claves: string[]) => {
    setTocados((previos) => {
      if (claves.every((c) => previos.has(c))) return previos;
      const siguiente = new Set(previos);
      for (const c of claves) siguiente.add(c);
      return siguiente;
    });
  }, []);

  /** Un error se muestra cuando el campo ya se visitó (DESIGN.md §4: al salir del campo, no en cada tecla). */
  const error = (clave: string) => (tocados.has(clave) ? analisis.errores[clave] : undefined);

  function recuperar() {
    if (!borradorPendiente) return;
    setFormulario(borradorPendiente.formulario);
    setBorradorPendiente(null);
    toast({ tono: "exito", mensaje: "Recuperamos tu borrador." });
  }

  function descartar() {
    borrarBorrador();
    setBorradorPendiente(null);
  }

  function mostrarQueFalta() {
    tocar(...clavesDelFormulario(formulario));
  }

  function generar() {
    mostrarQueFalta();
    if (!analisis.datos || !igv) return;
    // Tramo B: aquí se llamará a POST /api/cotizaciones.
    toast({ tono: "info", mensaje: "Todo listo. La generación del PDF se conecta en el siguiente paso." });
  }

  const puedeGenerar = analisis.datos !== null && igv !== null;
  const largoNotas = formulario.notas.length;

  return (
    <div className="flex flex-col gap-6">
      {borradorPendiente && (
        <Aviso
          tono="info"
          titulo="Tienes un borrador sin terminar"
          accion={
            <div className="flex flex-wrap gap-2">
              <Boton variante="primario" onClick={recuperar}>
                Recuperar borrador
              </Boton>
              <Boton variante="secundario" onClick={descartar}>
                Descartar
              </Boton>
            </div>
          }
        >
          {borradorPendiente.guardadoEn ? `Guardado el ${formatearFechaHora(borradorPendiente.guardadoEn)}. ` : ""}
          Mientras no elijas, no guardamos los cambios nuevos.
        </Aviso>
      )}

      <SeccionCliente formulario={formulario} actualizar={setFormulario} error={error} tocar={tocar} />

      <Tarjeta etiqueta="Ítems" icono={<ListBulletsIcon size={16} weight="light" aria-hidden />}>
        <SeccionItems
          formulario={formulario}
          actualizar={setFormulario}
          catalogo={catalogo.estado}
          reintentarCatalogo={catalogo.reintentar}
          importes={analisis.importes}
          error={error}
          tocar={tocar}
        />
        <div className="mt-6">
          {config.estado.tipo === "listo" ? (
            <BloqueTotales
              subtotal={analisis.totales.subtotal}
              igv={analisis.totales.igv}
              total={analisis.totales.total}
              igvPorcentaje={config.estado.datos.igv_porcentaje}
              preciosIncluyenIgv={config.estado.datos.precios_incluyen_igv}
            />
          ) : config.estado.tipo === "error" ? (
            <Aviso
              tono="error"
              titulo="No pudimos cargar la configuración"
              accion={
                <Boton variante="secundario" onClick={config.reintentar}>
                  Reintentar
                </Boton>
              }
            >
              {config.estado.mensaje} Sin ella no sabemos el IGV, así que aún no puedes generar.
            </Aviso>
          ) : (
            <div aria-busy="true" className="rounded-lg bg-surface p-4 sm:ml-auto sm:max-w-sm">
              <span className="sr-only" role="status">
                Cargando los totales…
              </span>
              <Skeleton className="h-5 w-full" />
              <Skeleton className="mt-2 h-5 w-full" />
              <Skeleton className="mt-4 h-9 w-2/3 sm:ml-auto" />
            </div>
          )}
        </div>
      </Tarjeta>

      <Tarjeta etiqueta="Notas" icono={<NotePencilIcon size={16} weight="light" aria-hidden />}>
        <CampoConVoz
          etiqueta="Notas para el cliente"
          multilinea
          opcional
          valor={formulario.notas}
          onCambio={(notas) => setFormulario((f) => ({ ...f, notas }))}
          onSalir={() => tocar("notas")}
          placeholder="Ej.: Incluye materiales básicos."
          error={largoNotas > MAX_NOTAS ? analisis.errores.notas : error("notas")}
          ayuda={`${largoNotas}/${MAX_NOTAS} caracteres. En el PDF van en una sola línea.`}
        />
      </Tarjeta>

      <div className="flex flex-col gap-3 sm:items-end">
        <Boton
          tamano="lg"
          icono={<FilePdfIcon size={20} weight="light" aria-hidden />}
          onClick={generar}
          disabled={!puedeGenerar}
          className="w-full sm:w-auto"
        >
          Generar PDF
        </Boton>
        {!puedeGenerar && (
          <div className="flex flex-col gap-1 text-sm text-text-muted sm:items-end sm:text-right" aria-live="polite">
            {analisis.pendientes.length > 0 ? (
              <>
                <p>Para generar, falta: {analisis.pendientes.join(" · ")}.</p>
                <Boton variante="fantasma" onClick={mostrarQueFalta} className="-ml-4 self-start sm:-mr-4 sm:ml-0 sm:self-end">
                  Mostrar qué falta
                </Boton>
              </>
            ) : (
              <p>{config.estado.tipo === "error" ? "Falta cargar la configuración." : "Cargando la configuración…"}</p>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
