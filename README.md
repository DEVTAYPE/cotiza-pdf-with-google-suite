# Cotizador PDF

Cotizador personal: arma cotizaciones en soles (con IGV), genera el PDF y lo envía por correo.

- `web/`: Next.js 16 en Vercel. Interfaz, voz, contraseña y Route Handlers que hablan con Apps Script.
- `gas/`: Apps Script. Guarda en Google Sheets, genera el PDF con una plantilla de Google Docs, lo deja en Drive y lo envía por Gmail.
- `docs/`: contrato de API (`API.md`) y esquema de datos (`DATOS.md`).

## Primeros pasos

```bash
cd web && npm install && npm run dev     # interfaz en http://localhost:3000
cd web && npm run ping                   # prueba la conexión firmada con Apps Script
cd gas && npm test && npm run push       # pruebas y subida del código de Apps Script
```

`web/.env.local` necesita `APPS_SCRIPT_URL` y `APPS_SCRIPT_HMAC_SECRETO` (ver `web/.env.example`).
El mismo secreto va en Apps Script → Configuración del proyecto → Propiedades del script → `HMAC_SECRETO`.

Más detalle en `CLAUDE.md`.
