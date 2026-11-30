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
| `config.obtener` | Prevista |
| `catalogo.listar` | Prevista |
| `clientes.buscar` | Prevista |
| `clientes.guardar` | Prevista |
| `cotizacion.generar` | Prevista |
| `cotizacion.enviar` | Prevista |
| `cotizacion.reenviar` | Prevista |
| `cotizacion.anular` | Prevista |
| `cotizaciones.listar` | Prevista |

### `ping`

- `datos`: `{}`
- Respuesta: `{ "pong": true, "hora": "<ISO 8601 en America/Lima>" }`, p. ej. `"2026-11-30T07:30:00.123-05:00"`.

## Notas

- La URL `/exec` responde **302** hacia `script.googleusercontent.com`. `doPost` ya se ejecutó en el POST; la redirección se sigue con un **GET** para leer el resultado. `fetch` lo hace por defecto (`redirect: "follow"`). Con curl usa `curl -L -d '…'` **sin** `-X POST`: si fuerzas POST en la redirección, Google responde 411.
- Nunca pongas el secreto en la URL ni en cabeceras.
- `e.postData.contents` trae el cuerpo crudo. Apps Script no da acceso a las cabeceras HTTP, por eso la firma viaja dentro del cuerpo.
- `Utilities.computeHmacSha256Signature` devuelve bytes con signo (-128..127); se pasan a hex con `(b & 0xff)`.
- Montos: enteros en céntimos en el código y en la API (ver `docs/DATOS.md`).
