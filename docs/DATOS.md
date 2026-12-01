# Esquema de datos (Google Sheets)

Las hojas se crean con `instalar()` (`gas/src/Hojas.js`), que se ejecuta a mano desde el editor de Apps Script. Una hoja por tabla; la fila 1 tiene los encabezados en negrita y congelados, en este orden. `instalar()` se puede ejecutar varias veces: no borra datos, solo agrega las hojas, los encabezados y las claves de Config que falten. Además fija la zona horaria de la hoja en `America/Lima` y borra "Hoja 1" solo si está totalmente vacía.

El código lee las columnas por nombre de encabezado, no por posición.

**Formatos:** texto (`@`) en `Config.valor`, `Clientes.num_doc`, `Clientes.telefono`, `Cotizaciones.numero`, `Cotizaciones.idempotencia` e `Items.numero_cotizacion`, para conservar los ceros a la izquierda y el `+`. Montos con `0.00`. Todo texto que se escribe pasa por `sanearCelda()` (`gas/src/Seguridad.js`).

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
| PLANTILLA_DOC_ID | ID del Google Doc plantilla (lo escribe `crearPlantilla()`) |
| CARPETA_PDF_ID | ID de carpeta de Drive |
| CARPETA_RESPALDO_ID | ID de carpeta de Drive |
| CORREO_COPIA | opcional |

## Catalogo

`codigo | descripcion | unidad | precio_unitario | activo`

- `activo`: `SI` / `NO` (solo `SI` aparece en `catalogo.listar`)
- `unidad`: unidad de medida (`und`, `hora`, `m`, `kg`…)
- `precio_unitario`: en soles, por ejemplo `150.50`

## Clientes

`id | tipo_doc | num_doc | nombre | correo | telefono | creado_en | actualizado_en`

- `tipo_doc`: `DNI` / `RUC` / `CE` / `OTRO`

## Cotizaciones

`numero | fecha | valido_hasta | cliente_id | cliente_nombre | cliente_correo | moneda | subtotal | igv | total | precios_incluyen_igv | estado | pdf_id | pdf_url | notas | idempotencia | enviada_en | reenvios | ultimo_reenvio_en | creada_en`

- `numero`: correlativo `COT-AAAA-NNNN`; se reinicia cada año.
- `estado`: `GENERANDO` / `GENERADA` / `ENVIADA` / `ANULADA` / `ERROR`. Transiciones en `docs/API.md` (Estados de una cotización) y `gas/src/Estados.js`.
- `fecha`, `valido_hasta` (= fecha + `VALIDEZ_DIAS`), `enviada_en`, `ultimo_reenvio_en` y `creada_en`: fecha y hora (Lima).
- `precios_incluyen_igv`: `SI` / `NO`, copiado de Config al generar (el correo usa este valor, no el de Config actual).
- `idempotencia`: UUID v4 que manda la web; evita duplicados por doble clic.
- `pdf_id` / `pdf_url`: PDF en `CARPETA_PDF_ID`, vacíos mientras está `GENERANDO`.
- `reenvios`: entero, empieza en 0.

## Items

`numero_cotizacion | linea | codigo | descripcion | unidad | cantidad | precio_unitario | importe`

- Se escriben al terminar el PDF, una fila por ítem (`linea` desde 1). `importe` es el de `calcularTotales`.

## Log

`fecha | nivel | accion | codigo | duracion_ms | mensaje`

- Sin datos personales (ni nombres, ni correos, ni documentos).
