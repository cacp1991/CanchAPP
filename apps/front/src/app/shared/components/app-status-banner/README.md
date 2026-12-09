# `<app-status-banner>` — Banner de alertas y notificaciones

## Propósito

Componente envoltorio sobre `p-message` / `p-tag` que estandariza alertas de validación, confirmaciones de éxito y las tarjetas de notificaciones (incluida la alerta amarilla obligatoria para pagos pendientes). Es uno de los 7 componentes reutilizables del documento de especificación de interfaces.

## Ubicación

`apps/front/src/app/shared/components/app-status-banner/`

## Estructura interna

```
app-status-banner/
├── README.md
├── app-status-banner.component.ts
├── app-status-banner.component.html
├── app-status-banner.component.css
├── app-status-banner.component.spec.ts
├── interfaz/app-status-banner.interfaz.ts
├── consts/app-status-banner.const.ts
└── services/app-status-banner.service.ts
```

## Inputs (`input()`)

| Entrada       | Tipo      | Por defecto         | Descripción                            |
| ------------- | --------- | ------------------- | -------------------------------------- |
| `title`       | `string`  | `''`                | Título de la alerta                    |
| `detail`      | `string`  | `''`                | Mensaje secundario                     |
| `icon`        | `string`  | `pi pi-info-circle` | Ícono de PrimeIcons                    |
| `accentColor` | `string`  | `#94A3B8`           | Color de acento del borde / ícono      |
| `bgColor`     | `string`  | `''`                | Color de fondo                         |
| `timestamp`   | `string`  | `''`                | Marca de tiempo                        |
| `dismissible` | `boolean` | `true`              | Muestra el botón para cerrar el banner |

## Outputs (`model()` / `output()`)

| Salida    | Tipo             | Descripción                      |
| --------- | ---------------- | -------------------------------- |
| `onClose` | `model<boolean>` | Emite `true` al cerrar el banner |
| `closed`  | `output<void>`   | Emite el cierre del banner       |

## Severidades predefinidas

`success`, `warn`, `error`, `info`. La severidad `warn` usa el tono amarillo `#EAB308` obligatorio para notificaciones de pago pendiente (CA-12.1).

## Ejemplo de uso

```html
<app-status-banner
  title="Pago pendiente"
  detail="Tiene una factura sin pagar"
  accentColor="#EAB308"
  timestamp="Hace 5 min"
  (onClose)="dismissNotification()"
></app-status-banner>
```

## Reglas de creación

Consulta la sección **"Componentes reutilizables (shared/components)"** en `AGENTS.md`.
