"use client";

import { useState } from "react";
import { ArrowsClockwiseIcon, PlusIcon } from "@phosphor-icons/react/ssr";
import { Aviso } from "@/components/ui/Aviso";
import { Boton } from "@/components/ui/Boton";
import { Dialogo, DialogoConfirmacion } from "@/components/ui/Dialogo";
import { EstadoVacio } from "@/components/ui/EstadoVacio";
import { CargandoLista, Skeleton } from "@/components/ui/Skeleton";
import { Tarjeta } from "@/components/ui/Tarjeta";
import { useToast } from "@/components/ui/Toast";

export function DemoAvisos() {
  const toast = useToast();
  const [confirmar, setConfirmar] = useState(false);
  const [informativo, setInformativo] = useState(false);

  return (
    <div className="flex flex-col gap-6">
      <div className="grid gap-3 md:grid-cols-2">
        <Aviso tono="info" titulo="Precios sin IGV">
          Los precios del catálogo no incluyen IGV; se suma el 18 % en el total.
        </Aviso>
        <Aviso tono="exito">Listo. Enviamos la cotización COT-2026-0012 a compras@ejemplo.pe.</Aviso>
        <Aviso tono="advertencia" titulo="Límite de correos">
          Llegamos al límite diario de correos de Google. Podrás enviar de nuevo mañana; el PDF ya está guardado.
        </Aviso>
        <Aviso
          tono="error"
          titulo="No pudimos conectar"
          accion={
            <Boton variante="secundario" icono={<ArrowsClockwiseIcon size={20} weight="light" aria-hidden />}>
              Reintentar
            </Boton>
          }
        >
          Revisa tu internet e inténtalo de nuevo.
        </Aviso>
      </div>

      <Tarjeta etiqueta="Diálogos y toasts">
        <div className="flex flex-wrap gap-3">
          <Boton variante="peligro" onClick={() => setConfirmar(true)}>
            Descartar cotización
          </Boton>
          <Boton variante="secundario" onClick={() => setInformativo(true)}>
            Abrir diálogo informativo
          </Boton>
          <Boton variante="secundario" onClick={() => toast({ tono: "exito", mensaje: "Cliente guardado." })}>
            Toast de éxito
          </Boton>
          <Boton variante="secundario" onClick={() => toast({ mensaje: "Tus cambios se guardan solos." })}>
            Toast informativo
          </Boton>
          <Boton variante="secundario" onClick={() => toast({ tono: "error", mensaje: "No pudimos generar el PDF. Inténtalo de nuevo." })}>
            Toast de error
          </Boton>
        </div>
      </Tarjeta>

      <div className="grid gap-4 md:grid-cols-2">
        <Tarjeta etiqueta="Skeleton">
          <CargandoLista filas={2} />
          <div className="mt-4 flex items-center gap-3" aria-hidden>
            <Skeleton className="size-11 rounded-md" />
            <div className="flex-1">
              <Skeleton className="h-4 w-1/2" />
              <Skeleton className="mt-2 h-3 w-1/3" />
            </div>
          </div>
        </Tarjeta>
        <div className="flex flex-col gap-4">
          <Tarjeta etiqueta="Estado vacío">
            <EstadoVacio
              titulo="Aún no tienes cotizaciones."
              descripcion="Crea la primera en menos de un minuto."
              accion={<Boton icono={<PlusIcon size={20} weight="light" aria-hidden />}>Nueva cotización</Boton>}
            />
          </Tarjeta>
          <Tarjeta etiqueta="Estado de error">
            <EstadoVacio
              variante="error"
              titulo="No pudimos cargar tu historial."
              descripcion="Revisa tu internet e inténtalo de nuevo."
              accion={
                <Boton variante="secundario" icono={<ArrowsClockwiseIcon size={20} weight="light" aria-hidden />}>
                  Reintentar
                </Boton>
              }
            />
          </Tarjeta>
        </div>
      </div>

      <DialogoConfirmacion
        abierto={confirmar}
        onCerrar={() => setConfirmar(false)}
        titulo="¿Descartar esta cotización?"
        descripcion="Se perderán los cambios."
        textoConfirmar="Descartar"
        textoCancelar="Seguir editando"
        peligro
        onConfirmar={() => {
          setConfirmar(false);
          toast({ mensaje: "Descartamos la cotización." });
        }}
      />
      <Dialogo
        abierto={informativo}
        onCerrar={() => setInformativo(false)}
        titulo="¿Qué pasa al enviar?"
        descripcion="Enviamos el PDF adjunto al correo del cliente y guardamos una copia en tu Drive."
        acciones={<Boton onClick={() => setInformativo(false)}>Entendido</Boton>}
      />
    </div>
  );
}
