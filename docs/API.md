# Contrato de API: Next.js ↔ Apps Script

Solo los Route Handlers de Next.js (servidor) hablan con Apps Script. El navegador nunca llama a la URL `/exec`.

## Petición

`POST <URL /exec>` con cuerpo JSON:

```json
{ "payload": "<string JSON>", "firma": "<hex>" }
```

- `payload` = `JSON.stringify({ accion, datos, ts, nonce })`
  - `accion`: string. Ver [Acciones](#acciones).
  - `datos`: objeto (puede ser `{}`).
  - `ts`: milisegundos desde epoch al momento de firmar.
  - `nonce`: UUID v4.
- `firma` = `HMAC-SHA256(HMAC_SECRETO, payload)` en hex minúscula (64 caracteres).
  Se firma **el string exacto** de `payload`, no un objeto re-serializado.

Implementación: `web/lib/firma.ts` y `web/lib/cliente-apps-script.ts` (Next.js), `gas/src/Firma.js` y `gas/src/Main.js` (Apps Script).

## Validación en Apps Script (en este orden)

| # | Verificación | Si falla |
|---|---|---|
| 1 | El cuerpo es `{payload: string, firma: hex64}` y la firma coincide (comparación de tiempo constante) | `FIRMA_INVALIDA` |
| – | El `payload` firmado es un objeto JSON | `DATOS_INVALIDOS` (`campos.payload`) |
| 2 | `ts` es número y `|ahora − ts| ≤ 300000 ms` | `PETICION_VENCIDA` |
| 3 | `nonce` es UUID v4 y no se usó (CacheService del script, 600 s) | `PETICION_REPETIDA` |
| 4 | `accion` está registrada | `ACCION_DESCONOCIDA` |
| 5 | `datos` es un objeto, y luego la validación propia de cada acción | `DATOS_INVALIDOS` |

Si falta la propiedad del script `HMAC_SECRETO`, la respuesta es `ERROR_INTERNO` y se registra en los logs.
El nonce se marca como usado en el paso 3, antes de ejecutar la acción. Reintentar un sobre ya enviado siempre da `PETICION_REPETIDA`: para reintentar, se arma un sobre nuevo.

## Respuesta

Siempre HTTP 200 con JSON.

Éxito:

```json
{ "ok": true, "datos": { } }
```

Error:

```json
{
  "ok": false,
  "error": {
    "codigo": "<CODIGO>",
    "mensaje": "<texto en español para el usuario>",
    "campos": { "<campo>": "<motivo>" }
  }
}
```

`campos` solo aparece con `DATOS_INVALIDOS`. Nunca se devuelven trazas de error.

### Códigos

| Código | Cuándo |
|---|---|
| `FIRMA_INVALIDA` | Cuerpo mal formado o firma que no coincide |
| `PETICION_VENCIDA` | `ts` fuera de la ventana de ±5 min |
| `PETICION_REPETIDA` | `nonce` ya usado o inválido |
| `ACCION_DESCONOCIDA` | Acción no registrada (también un GET a `/exec`) |
| `DATOS_INVALIDOS` | Datos que no cumplen las reglas de la acción |
| `NO_ENCONTRADO` | El recurso pedido no existe |
| `YA_ENVIADA` | La cotización ya se envió |
| `ESTADO_INVALIDO` | La operación no aplica al estado actual |
| `CUOTA_AGOTADA` | Se agotó una cuota diaria de Google (p. ej. Gmail) |
| `ERROR_INTERNO` | Cualquier otro fallo; el detalle queda solo en los logs |

En Next.js, `web/lib/cliente-apps-script.ts` también devuelve `ERROR_INTERNO` cuando hay un fallo de red, cuando pasan 10 s sin respuesta o cuando la respuesta no es JSON válido.

## Acciones

| Acción | Estado |
|---|---|
| `ping` | **Implementada** (Fase 0) |
| `config.obtener` | **Implementada** (Fase 2) |
| `catalogo.listar` | **Implementada** (Fase 2) |
| `clientes.buscar` | **Implementada** (Fase 2) |
| `clientes.guardar` | **Implementada** (Fase 2) |
| `cotizacion.generar` | Prevista |
| `cotizacion.enviar` | Prevista |
| `cotizacion.reenviar` | Prevista |
| `cotizacion.anular` | Prevista |
| `cotizaciones.listar` | Prevista |

### `ping`

- `datos`: `{}`
- Respuesta: `{ "pong": true, "hora": "<ISO 8601 en America/Lima>" }`, p. ej. `"2026-11-30T07:30:00.123-05:00"`.

### Reglas comunes (Fase 2 en adelante)

- Los campos de la API usan **snake_case**, igual que las columnas de `docs/DATOS.md`.
- Montos en **céntimos enteros**.
- Si una validación falla: `DATOS_INVALIDOS` con `campos` (`{ campo: motivo }`). El Log guarda solo los nombres de los campos, nunca los valores.
- Cualquier excepción (falta una hoja, Config inválida, candado ocupado más de 10 s…): `ERROR_INTERNO` con mensaje genérico. El detalle queda en la hoja Log y en Stackdriver.

### `config.obtener`

- `datos`: `{}`
- Respuesta:
  ```json
  {
    "empresa": { "nombre": "", "ruc": "", "direccion": "", "telefono": "", "correo": "" },
    "moneda": "PEN", "simbolo": "S/",
    "igv_porcentaje": 18, "precios_incluyen_igv": false, "validez_dias": 15,
    "condiciones": "", "forma_pago": ""
  }
  ```
- Usa una lista blanca: **nunca** incluye `PLANTILLA_DOC_ID`, `CARPETA_PDF_ID`, `CARPETA_RESPALDO_ID`, `CORREO_COPIA` ni `TEXTO_PRIVACIDAD`.
- La configuración se guarda 60 s en caché (CacheService). Para ver un cambio de la hoja al instante, ejecuta `limpiarCacheConfig()` en el editor.
- Errores: `ERROR_INTERNO` si `IGV_PORCENTAJE` no es un número de 0 a 100, si `PRECIOS_INCLUYEN_IGV` no es `SI`/`NO` o si `VALIDEZ_DIAS` no es un entero de 1 a 365. Una celda vacía toma el valor por defecto.

### `catalogo.listar`

- `datos`: `{}`
- Respuesta: `{ "items": [ { "codigo": "P-001", "descripcion": "…", "unidad": "und", "precio_unitario": 700 } ] }`
- Solo filas con `activo` = `SI` (sin distinguir mayúsculas ni espacios). `precio_unitario` en céntimos.
- Se omiten las filas activas sin descripción o con un precio vacío, negativo o que no es número (aviso en la consola con el código).

### `clientes.buscar`

- `datos`: `{ "texto": "<de 2 a 100 caracteres>" }`
- Respuesta: `{ "clientes": [ { "id", "tipo_doc", "num_doc", "nombre", "correo", "telefono" } ] }`
- Busca en `nombre` y `num_doc` sin distinguir mayúsculas ni tildes. Devuelve como máximo 10, primero los que empiezan con el texto.
- Errores: `DATOS_INVALIDOS` con `campos.texto` si hay menos de 2 o más de 100 caracteres.

### `clientes.guardar`

- `datos`: `{ "cliente": { "tipo_doc", "num_doc", "nombre", "correo", "telefono"? } }`
- Crea o actualiza según `tipo_doc` + `num_doc`, bajo el candado del script. Al actualizar se conservan `id` y `creado_en`.
- Respuesta: `{ "cliente": { "id", "tipo_doc", "num_doc", "nombre", "correo", "telefono", "creado_en", "actualizado_en" }, "creado": true }`. Fechas en ISO 8601, hora de Lima.
- Normalización: se recortan y colapsan espacios; `tipo_doc` y `num_doc` en mayúsculas (`num_doc` sin espacios, salvo `OTRO`); `correo` en minúsculas; `telefono` sin espacios, guiones ni paréntesis.
- Reglas (`DATOS_INVALIDOS` con el campo):

  | Campo | Regla |
  |---|---|
  | `cliente` | Debe ser un objeto |
  | `tipo_doc` | `DNI`, `RUC`, `CE` u `OTRO` |
  | `num_doc` | Texto (no número). DNI: 8 dígitos. RUC: 11 dígitos que empiezan con 10, 15, 16, 17 o 20. CE: de 9 a 12 letras o números. OTRO: de 1 a 20 caracteres |
  | `nombre` | De 2 a 150 caracteres |
  | `correo` | Obligatorio, válido, hasta 254 caracteres |
  | `telefono` | Opcional; de 6 a 15 dígitos con `+` opcional |

- Todo texto se escribe saneado: si empieza con `= + - @`, una tabulación o un salto de línea, se antepone `'` y Sheets lo guarda como texto, sin ejecutarlo.

### Validación de ítems (ya disponible para la Fase 5)

`validarItems` (`gas/src/Validacion.js`) se usará en `cotizacion.generar`. Reglas: de 1 a 50 ítems; `codigo` opcional de hasta 30 caracteres; `descripcion` de 1 a 300; `unidad` de 1 a 20; `cantidad` número mayor que 0, hasta 3 decimales, máximo 100000; `precio_unitario` entero en céntimos de 0 a 100000000. Además, el importe de cada línea no puede pasar de 10¹² céntimos (S/ 10,000,000,000.00), para que el cálculo quede exacto. Los campos con error se nombran `items[2].cantidad`.

Cálculo (`gas/src/Calculos.js`, casos en `docs/casos-calculo.json`): `importe = Math.round(cantidad × precio)`, calculado en milésimas enteras para evitar errores de coma flotante. Sin IGV incluido: `igv = Math.round(subtotal × igv% / 100)`. Con IGV incluido: `subtotal = Math.round(total × 100 / (100 + igv%))`, `igv = total − subtotal`.

## Notas

- La URL `/exec` responde **302** hacia `script.googleusercontent.com`. `doPost` ya se ejecutó en el POST; la redirección se sigue con un **GET** para leer el resultado. `fetch` lo hace por defecto (`redirect: "follow"`). Con curl usa `curl -L -d '…'` **sin** `-X POST`: si fuerzas POST en la redirección, Google responde 411.
- Nunca pongas el secreto en la URL ni en cabeceras.
- `e.postData.contents` trae el cuerpo crudo. Apps Script no da acceso a las cabeceras HTTP, por eso la firma viaja dentro del cuerpo.
- `Utilities.computeHmacSha256Signature` devuelve bytes con signo (-128..127); se pasan a hex con `(b & 0xff)`.
- Montos: enteros en céntimos en el código y en la API (ver `docs/DATOS.md`).
