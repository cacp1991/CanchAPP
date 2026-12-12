# `<app-components-book-a-time-slot>` — Reservar un horario (HU-10)

## Propósito

Página de selección y confirmación de reservas horarias (**HU-10**, criterios `CA-10.1` a `CA-10.5`). Permite seleccionar escenario deportivo, validar fecha no pasada (`CA-10.2`), elegir franjas horarias disponibles (`16:00`–`22:00`) con prevención de colisiones (`CA-10.3`), revisar el resumen en COP (`CA-10.4`) y confirmar la reserva (`CA-10.5`).

## Ubicación

`apps/front/src/app/core/layout/pages/components-book-a-time-slot/`

## Estructura interna

```
components-book-a-time-slot/
├── README.md
├── components-book-a-time-slot.component.ts
├── components-book-a-time-slot.component.html
├── components-book-a-time-slot.component.css
├── components-book-a-time-slot.component.spec.ts
├── consts/
│   └── components-book-a-time-slot.const.ts
├── interfaz/
│   └── components-book-a-time-slot.interfaz.ts
└── services/
    └── components-book-a-time-slot.service.ts
```

## Componentes reutilizables integrados

| Componente            | Uso en la página                                                                        |
| --------------------- | --------------------------------------------------------------------------------------- |
| `<app-form-field>`    | Selector de escenario deportivo y datepicker con bloqueo de fechas pasadas              |
| `<app-slot-grid>`     | Matriz de franjas `variant="slots"` con estado ocupado tachado y selección activa       |
| `<app-status-banner>` | Alerta de colisión (`CA-10.3`) y confirmación con enlace `Ver Mis Reservas` (`CA-10.5`) |
| `<app-button>`        | Acción primaria `Confirmar Reserva`                                                     |
| `<app-bottom-nav>`    | Barra inferior flotante en móvil y tablet                                               |

## Rutas

Registradas en `apps/front/src/app/app.routes.ts`:

```ts
{ path: 'reservar', loadComponent: ... }
{ path: 'reservar/:courtId', loadComponent: ... }
{ path: 'book-a-time-slot', redirectTo: '/reservar', pathMatch: 'full' }
```
