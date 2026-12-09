# `components-tournaments` — Torneos (HU-14)

## Propósito

Página standalone Angular 22 que implementa la vista **Torneos (HU-14)** con tarjetas visuales de torneos, premios, fecha, sede, cupos disponibles en tiempo real, prevención de doble inscripción (CA-14.3) y cierre automático al agotar cupos (CA-14.4).

## Ruta

- `/torneos` (redirección desde `/tournaments`)

## Componentes reutilizados

- `<app-media-card variant="tournament-hero">`
- `<app-button>`
- `<app-status-banner>`
- `<app-slot-grid variant="pill">`
- `<app-bottom-nav variant="floating">`

## Comportamiento responsive

- **Móvil (`< 640px`)**: una columna, encabezado con botón atrás y barra inferior flotante (`Explorar` activo).
- **Tableta (`640px – 1023px`)**: barra de KPIs, filtros por disciplina y grilla de 2 columnas.
- **Escritorio (`>= 1024px`)**: barra lateral fija, oculta navegación móvil y muestra grilla de 2 a 3 columnas (`>= 1440px`).
