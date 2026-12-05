import type { Metadata } from "next";
import { Logo } from "@/components/Logo";
import { Tarjeta } from "@/components/ui/Tarjeta";
import { FormularioLogin } from "./FormularioLogin";

export const metadata: Metadata = {
  title: "Entrar · Cotizador PDF",
};

export default function PaginaLogin() {
  return (
    <main className="flex flex-1 flex-col items-center justify-center px-4 py-12 md:px-6">
      <div className="w-full max-w-sm">
        <div className="mb-8 flex justify-center">
          <Logo variante="login" />
        </div>
        <Tarjeta como="div">
          <h1 className="text-lg font-semibold text-text">Ingresa tu contraseña</h1>
          <p className="mt-1 mb-6 text-sm text-text-muted">Este cotizador es privado.</p>
          <FormularioLogin />
        </Tarjeta>
      </div>
    </main>
  );
}
