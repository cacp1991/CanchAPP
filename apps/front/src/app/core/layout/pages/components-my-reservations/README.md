# `<app-components-my-reservations>` — Mis Reservas (HU-11)

## Propósito

Página de consulta de estados y cancelación de reservas (**HU-11**, criterios `CA-11.1` a `CA-11.4`). Muestra las reservas con su estado (`Confirmada`, `Pendiente de pago`, `Cancelada`), aplica la regla temporal de 2 horas (`diffMinutes >= 120`), abre confirmación de cancelación con liberación inmediata de franja y se adapta de móvil a tablet y PC de escritorio.

## Ubicación

`apps/front/src/app/core/layout/pages/components-my-reservations/`

## Estructura interna

```
components-my-reservations/
├── README.md
├── components-my-reservations.component.ts
├── components-my-reservations.component.html
├── components-my-reservations.component.css
├── components-my-reservations.component.spec.ts
├── consts/
│   └── components-my-reservations.const.ts
├── interfaz/
│   └── components-my-reservations.interfaz.ts
└── services/
    └── components-my-reservations.service.ts
```

## Componentes reutilizables integrados

| Componente            | Uso en la página                                                             |
| --------------------- | ---------------------------------------------------------------------------- |
| `<app-media-card>`    | Tarjetas `variant="reservation"` con código, sede, horario, precio y estado  |
| `<app-button>`        | Botón compacto `+ Nueva` y botón `Cancelar reserva`                          |
| `<app-confirm-modal>` | Diálogo `¿Seguro que quieres cancelar esta reserva?` (`CA-11.2`) y `+ Nueva` |
| `<app-status-banner>` | Confirmaciones de cancelación y creación de reserva                          |
| `<app-slot-grid>`     | Filtros por estado en tablet y escritorio                                    |
| `<app-bottom-nav>`    | Barra inferior flotante con `Reservas` activo en móvil y tablet              |

## Rutas

Registrada en `apps/front/src/app/app.routes.ts`:

```ts
{ path: 'reservas', loadComponent: ... }
{ path: 'my-reservations', redirectTo: '/reservas', pathMatch: 'full' }
```
