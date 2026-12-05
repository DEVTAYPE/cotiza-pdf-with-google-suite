import { redirect } from "next/navigation";

// La portada lleva directo al formulario. El historial llega en la Fase 6.
export default function Inicio() {
  redirect("/cotizaciones/nueva");
}
