# `components-open-match` — Partidos abiertos (HU-13)

## Propósito

Página standalone Angular 22 que implementa la vista **Partidos abiertos (HU-13)** con tarjetas multimedia de fondo completo, horario, nivel, sede, cupos disponibles, unión interactiva y estado **Completo** para partidos sin cupos.

## Ruta

- `/partidos` (redirección desde `/open-match`)

## Componentes reutilizados

- `<app-media-card variant="match-hero">`
- `<app-button>`
- `<app-status-banner>`
- `<app-slot-grid variant="pill">`
- `<app-bottom-nav variant="floating">`

## Comportamiento responsive

- **Móvil (`< 640px`)**: una columna vertical fiel al mockup con barra inferior flotante (`Explorar` activo).
- **Tableta (`640px – 1023px`)**: indicadores KPI, filtros por disciplina y grilla de 2 columnas.
- **Escritorio (`>= 1024px`)**: barra lateral fija, oculta navegación móvil y grilla de 2 columnas.
