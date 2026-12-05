import { EncabezadoApp } from "@/components/EncabezadoApp";
import { ProveedorToast } from "@/components/ui/Toast";

export default function LayoutCotizaciones({ children }: LayoutProps<"/cotizaciones">) {
  return (
    <ProveedorToast>
      <EncabezadoApp />
      {children}
    </ProveedorToast>
  );
}
