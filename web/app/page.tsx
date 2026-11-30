import { Logo } from "@/components/Logo";

// Pantalla temporal. El login y las pantallas reales llegan en las Fases 4 a 6.
export default function Inicio() {
  return (
    <main className="flex flex-1 flex-col items-center justify-center gap-4 px-4 py-16 text-center">
      <Logo variante="login" />
      <p className="max-w-xs text-base text-text-muted">Estamos preparando tu cotizador. Muy pronto podrás usarlo aquí.</p>
    </main>
  );
}
