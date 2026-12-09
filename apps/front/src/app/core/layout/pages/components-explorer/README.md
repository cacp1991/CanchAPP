# `components-explorer` — Explorar y Disciplinas (Landing Page · HU-07)

## Propósito

Landing page standalone Angular 22 que reúne la vista principal **Explorar** (encabezado con acceso rápido a Partidos, Torneos y notificaciones, buscador por sede/barrio/ciudad, selector de ubicación GPS, clubes cercanos ordenados por distancia con redirección a reserva y grilla interactiva de 10 disciplinas).

## Ruta

- `/explorar` (ruta raíz `''` redirige aquí; `/explorer` redirige a `/explorar`)

## Redirecciones conectadas

- **Partidos** → `/partidos` (`components-open-match`)
- **Torneos** → `/torneos` (`components-tournaments`)
- **Reserva aquí** → `/reservar/:courtId` (`components-book-a-time-slot`)
- **Notificaciones (`Ver reservas`) / Reservas** → `/reservas` (`components-my-reservations`)
- **Administración / Perfil** → `/admin` (`panel_admin`)
- **Inicio / Iniciar sesión** → `/auth`

## Componentes reutilizados

- `<app-form-field>` (buscador pill)
- `<app-button>` (`Reserva aquí` y acciones vacías)
- `<app-status-banner>` (notificaciones y estado vacío)
- `<app-confirm-modal>` (cambio de zona GPS)
- `<app-bottom-nav variant="floating">` (`Explorar` activo)

## Comportamiento responsive

- **Móvil (`< 640px`)**: fidelidad completa al mockup en 1 columna para clubes y 2 columnas para las 10 disciplinas, con barra inferior flotante.
- **Tableta (`640px – 1023px`)**: clubes en 2 columnas y disciplinas en 3 columnas.
- **Escritorio (`>= 1024px`)**: barra lateral fija, fila horizontal de buscador + tarjeta GPS, clubes en 2 columnas y disciplinas en 5 columnas, ocultando la navegación inferior móvil.
