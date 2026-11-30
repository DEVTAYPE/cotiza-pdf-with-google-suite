# Esquema de datos (Google Sheets)

Las hojas se crean en la Fase 2. Una hoja por tabla; la fila 1 tiene los encabezados, en este orden.

**Montos:** en el código y en la API son **enteros en céntimos** (S/ 12.50 → `1250`). En Sheets se guardan en soles con 2 decimales. La conversión se hace solo al leer y escribir la hoja.

**Fechas:** zona horaria `America/Lima`.

## Config

`clave | valor`

| Clave | Ejemplo / valor por defecto |
|---|---|
| EMPRESA_NOMBRE | |
| EMPRESA_RUC | |
| EMPRESA_DIRECCION | |
| EMPRESA_TELEFONO | |
| EMPRESA_CORREO | |
| MONEDA | `PEN` |
| SIMBOLO | `S/` |
| IGV_PORCENTAJE | `18` |
| PRECIOS_INCLUYEN_IGV | `NO` |
| VALIDEZ_DIAS | `15` |
| CONDICIONES | |
| FORMA_PAGO | |
| TEXTO_PRIVACIDAD | |
| PLANTILLA_DOC_ID | ID del Google Doc plantilla |
| CARPETA_PDF_ID | ID de carpeta de Drive |
| CARPETA_RESPALDO_ID | ID de carpeta de Drive |
| CORREO_COPIA | opcional |

## Catalogo

`codigo | descripcion | unidad | precio_unitario | activo`

- `activo`: `SI` / `NO`

## Clientes

`id | tipo_doc | num_doc | nombre | correo | telefono | creado_en | actualizado_en`

- `tipo_doc`: `DNI` / `RUC` / `CE` / `OTRO`

## Cotizaciones

`numero | fecha | valido_hasta | cliente_id | cliente_nombre | cliente_correo | moneda | subtotal | igv | total | precios_incluyen_igv | estado | pdf_id | pdf_url | notas | idempotencia | enviada_en | reenvios | ultimo_reenvio_en | creada_en`

- `numero`: correlativo `COT-AAAA-NNNN`; se reinicia cada año.
- `estado`: `GENERANDO` / `GENERADA` / `ENVIADA` / `ANULADA` / `ERROR`

## Items

`numero_cotizacion | linea | codigo | descripcion | unidad | cantidad | precio_unitario | importe`

## Log

`fecha | nivel | accion | codigo | duracion_ms | mensaje`

- Sin datos personales (ni nombres, ni correos, ni documentos).
