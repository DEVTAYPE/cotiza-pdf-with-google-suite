// Une clases de Tailwind ignorando valores vacíos. Módulo puro.
export function cx(...clases: Array<string | false | null | undefined>): string {
  return clases.filter(Boolean).join(" ");
}
