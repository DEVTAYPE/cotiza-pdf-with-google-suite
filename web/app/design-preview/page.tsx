import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Preview } from "./Preview";

export const metadata: Metadata = {
  title: "Sistema de diseño · Cotizador PDF",
  robots: { index: false, follow: false },
};

/** Página de validación del sistema de diseño. Solo existe en desarrollo. */
export default function DesignPreviewPage() {
  if (process.env.NODE_ENV === "production") notFound();
  return <Preview />;
}
