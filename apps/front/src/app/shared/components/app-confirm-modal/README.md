# `<app-confirm-modal>` — Modal de confirmación (GPS, cancelación, biometría)

## Propósito

Componente envoltorio sobre `p-dialog` que renderiza modales de permiso GPS, confirmación de cancelación (CA-11.2), escaneo biométrico (HU-04) y aviso a visitantes (HU-06). Es uno de los 7 componentes reutilizables del documento de especificación de interfaces.

## Ubicación

`apps/front/src/app/shared/components/app-confirm-modal/`

## Estructura interna

```
app-confirm-modal/
├── README.md
├── app-confirm-modal.component.ts
├── app-confirm-modal.component.html
├── app-confirm-modal.component.css
├── app-confirm-modal.component.spec.ts
├── interfaz/app-confirm-modal.interfaz.ts
├── consts/app-confirm-modal.const.ts
└── services/app-confirm-modal.service.ts
```

## Inputs (`input()`)

| Entrada        | Tipo      | Por defecto             | Descripción                  |
| -------------- | --------- | ----------------------- | ---------------------------- |
| `visible`      | `boolean` | `false`                 | Visibilidad del modal        |
| `title`        | `string`  | `''`                    | Título del modal             |
| `message`      | `string`  | `''`                    | Mensaje a mostrar            |
| `icon`         | `string`  | `pi pi-question-circle` | Ícono de PrimeIcons          |
| `accentColor`  | `string`  | `#A3E635`               | Color de acento              |
| `confirmLabel` | `string`  | `Sí, confirmar`         | Etiqueta del botón confirmar |
| `cancelLabel`  | `string`  | `Cancelar`              | Etiqueta del botón cancelar  |

## Outputs (`output()`)

| Salida      | Tipo      | Descripción                     |
| ----------- | --------- | ------------------------------- |
| `confirmed` | `boolean` | Emite `true` al confirmar       |
| `closed`    | `boolean` | Emite `true` al cerrar/cancelar |

## Presets predefinidos

`gps`, `cancellation`, `biometric`, `visitor` con títulos y etiquetas ya definidos.

## Ejemplo de uso

```html
<app-confirm-modal
  [visible]="showCancelModal"
  title="¿Seguro que quieres cancelar esta reserva?"
  accentColor="#EAB308"
  confirmLabel="Sí, cancelar reserva"
  cancelLabel="Conservar"
  (confirmed)="onCancelConfirmed()"
  (closed)="onCancelClosed()"
></app-confirm-modal>
```

## Reglas de creación

Consulta la sección **"Componentes reutilizables (shared/components)"** en `AGENTS.md`.
