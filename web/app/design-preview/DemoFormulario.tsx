"use client";

import { useState } from "react";
import { MagnifyingGlassIcon, PlusIcon, UserIcon } from "@phosphor-icons/react/ssr";
import { Autocompletar } from "@/components/ui/Autocompletar";
import { BloqueTotales } from "@/components/ui/BloqueTotales";
import { Boton } from "@/components/ui/Boton";
import { Campo } from "@/components/ui/Campo";
import { CampoConVoz } from "@/components/ui/CampoConVoz";
import { CampoDinero } from "@/components/ui/CampoDinero";
import { Selector } from "@/components/ui/Selector";
import { TablaItems } from "@/components/ui/TablaItems";
import type { ItemCotizacion } from "@/components/ui/TablaItems";
import { Tarjeta } from "@/components/ui/Tarjeta";
import { useToast } from "@/components/ui/Toast";
import { formatearMoneda } from "@/lib/formato";
import { CATALOGO, CLIENTES, ITEMS_INICIALES } from "./datos";
import type { ClienteFicticio, ProductoFicticio } from "./datos";

const IGV = 18;

export function DemoFormulario() {
  const toast = useToast();
  const [textoCliente, setTextoCliente] = useState("");
  const [cliente, setCliente] = useState<ClienteFicticio | null>(null);
  const [textoCatalogo, setTextoCatalogo] = useState("");
  const [items, setItems] = useState<ItemCotizacion[]>(ITEMS_INICIALES);
  const [notas, setNotas] = useState("");
  const [descripcion, setDescripcion] = useState("Trabajos de mantenimiento en local comercial");
  const [precio, setPrecio] = useState<number | null>(15000);
  const [correo, setCorreo] = useState("correo-invalido");

  const subtotal = items.reduce((s, i) => s + Math.round(i.cantidad * i.precioUnitario), 0);
  const igv = Math.round((subtotal * IGV) / 100);

  function agregarDesdeCatalogo(p: ProductoFicticio) {
    setItems((lista) => [
      ...lista,
      { id: `i${Date.now()}`, codigo: p.codigo, descripcion: p.descripcion, unidad: p.unidad, cantidad: 1, precioUnitario: p.precio },
    ]);
    setTextoCatalogo("");
    toast({ tono: "exito", mensaje: `Agregamos “${p.descripcion}”.` });
  }

  return (
    <div className="flex flex-col gap-6">
      {/* Estados de campo */}
      <Tarjeta etiqueta="Estados de campo">
        <div className="grid gap-5 md:grid-cols-2">
          <Campo etiqueta="Nombre o razón social" placeholder="Ej.: Ferretería San Martín" ayuda="Como figura en su documento." />
          <Campo etiqueta="Teléfono (foco simulado)" tipo="tel" defaultValue="987 654 321" className="border-accent ring-1 ring-accent" opcional />
          <Campo
            etiqueta="Correo del cliente"
            tipo="email"
            value={correo}
            onChange={(e) => setCorreo(e.target.value)}
            error={/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(correo) ? undefined : "Escribe un correo válido, por ejemplo nombre@correo.com."}
            exito={/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(correo) ? "Correo válido." : undefined}
          />
          <Campo etiqueta="Número de documento" defaultValue="20601234567" exito="RUC con 11 dígitos." />
          <Campo etiqueta="Código (deshabilitado)" defaultValue="COT-2026-0013" disabled ayuda="Se asigna al generar el PDF." />
          <Selector
            etiqueta="Tipo de documento"
            textoVacio="Elige un tipo"
            defaultValue="RUC"
            opciones={[
              { valor: "DNI", texto: "DNI" },
              { valor: "RUC", texto: "RUC" },
              { valor: "CE", texto: "Carné de extranjería" },
              { valor: "OTRO", texto: "Otro" },
            ]}
          />
          <CampoDinero etiqueta="Precio unitario" valor={precio} onCambio={setPrecio} ayuda={precio === null ? "Sin monto." : `Guardado como ${precio} céntimos (${formatearMoneda(precio)}).`} />
          <Campo etiqueta="Cantidad" tipo="number" defaultValue="0" error="La cantidad debe ser mayor que cero." />
        </div>
      </Tarjeta>

      {/* Dictado */}
      <Tarjeta etiqueta="Dictado por voz">
        <div className="grid gap-5 md:grid-cols-2">
          <CampoConVoz etiqueta="Descripción del trabajo" valor={descripcion} onCambio={setDescripcion} ayuda="Toca el micrófono y habla." />
          <CampoConVoz etiqueta="Notas" multilinea opcional valor={notas} onCambio={setNotas} placeholder="Ej.: Incluye materiales básicos." />
        </div>
      </Tarjeta>

      {/* Cliente */}
      <Tarjeta etiqueta="Cliente" icono={<UserIcon size={16} weight="light" aria-hidden />}>
        <Autocompletar
          etiqueta="Buscar cliente"
          placeholder="Nombre o número de documento"
          icono={<MagnifyingGlassIcon size={20} weight="light" />}
          opciones={CLIENTES}
          obtenerClave={(c) => c.id}
          obtenerTexto={(c) => c.nombre}
          obtenerBusqueda={(c) => c.numDoc}
          obtenerSecundario={(c) => `${c.tipoDoc} ${c.numDoc} · ${c.correo}`}
          texto={textoCliente}
          onCambioTexto={(t) => {
            setTextoCliente(t);
            if (cliente && t !== cliente.nombre) setCliente(null);
          }}
          onSeleccionar={setCliente}
          ayuda={cliente ? `Elegiste: ${cliente.tipoDoc} ${cliente.numDoc}.` : "Prueba con “quispe” o “2060”."}
          accionSinResultados={
            <Boton variante="fantasma" icono={<PlusIcon size={20} weight="light" aria-hidden />}>
              Crear cliente nuevo
            </Boton>
          }
        />
      </Tarjeta>

      {/* Ítems */}
      <Tarjeta etiqueta="Ítems">
        <div className="mb-4">
          <Autocompletar
            etiqueta="Agregar desde el catálogo"
            placeholder="Busca por nombre o código"
            icono={<MagnifyingGlassIcon size={20} weight="light" />}
            opciones={CATALOGO}
            obtenerClave={(p) => p.codigo}
            obtenerTexto={(p) => p.descripcion}
            obtenerBusqueda={(p) => p.codigo}
            obtenerSecundario={(p) => `${p.codigo} · ${formatearMoneda(p.precio)} por ${p.unidad}`}
            texto={textoCatalogo}
            onCambioTexto={setTextoCatalogo}
            onSeleccionar={agregarDesdeCatalogo}
          />
        </div>
        <p className="mb-3 text-sm text-text-muted">Achica la ventana por debajo de 640 px para ver las tarjetas.</p>
        <TablaItems
          items={items}
          onCambiar={(id, c) => setItems((l) => l.map((i) => (i.id === id ? { ...i, ...c } : i)))}
          onQuitar={(id) => setItems((l) => l.filter((i) => i.id !== id))}
          onAgregar={() =>
            setItems((l) => [...l, { id: `i${Date.now()}`, descripcion: "", unidad: "und", cantidad: 1, precioUnitario: 0 }])
          }
        />
        <div className="mt-6">
          <BloqueTotales subtotal={subtotal} igv={igv} total={subtotal + igv} igvPorcentaje={IGV} preciosIncluyenIgv={false} />
        </div>
        <div className="mt-6 grid gap-3 md:grid-cols-2">
          <p className="text-sm font-medium text-text-muted md:col-span-2">Solo lectura (vista previa):</p>
          <div className="md:col-span-2">
            <TablaItems items={items.slice(0, 2)} soloLectura />
          </div>
          <BloqueTotales subtotal={10000} igv={1800} total={11800} igvPorcentaje={IGV} preciosIncluyenIgv className="sm:ml-0" />
        </div>
      </Tarjeta>
    </div>
  );
}
