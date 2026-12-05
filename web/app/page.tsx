import { CloudCheckIcon } from "@phosphor-icons/react/ssr";
import { Logo } from "@/components/Logo";
import { Tarjeta } from "@/components/ui/Tarjeta";
import { BotonCerrarSesion } from "./BotonCerrarSesion";
import { EstadoConexion } from "./EstadoConexion";

// Portada provisional (Fase 4). El formulario y el historial llegan en las Fases 5 y 6.
export default function Inicio() {
  return (
    <>
      <header className="h-14 border-b border-border bg-surface-elevated">
        <div className="mx-auto flex h-full max-w-2xl items-center justify-between px-4 md:px-6">
          <Logo variante="encabezado" />
          <BotonCerrarSesion />
        </div>
      </header>
      <main className="mx-auto w-full max-w-2xl flex-1 px-4 py-8 md:px-6">
        <h1 className="text-2xl font-semibold text-text md:text-3xl">Sesión iniciada</h1>
        <p className="mt-2 text-base text-text-muted">Pronto podrás crear tus cotizaciones desde aquí.</p>
        <Tarjeta
          etiqueta="Conexión con Google"
          icono={<CloudCheckIcon size={16} weight="light" aria-hidden />}
          className="mt-8"
        >
          <EstadoConexion />
        </Tarjeta>
      </main>
    </>
  );
}
