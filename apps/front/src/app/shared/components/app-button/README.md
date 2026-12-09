# `<app-button>` — Wrapper reutilizable sobre `p-button` de PrimeNG

## Propósito

Componente envoltorio (wrapper) parametrizado mediante señales de Angular 22.
Estandariza colores, estados y validaciones de los botones en toda la aplicación
CanchApp, evitando escribir controles desde cero. Es uno de los 7 componentes
reutilizables definidos en el documento de especificación de interfaces.

## Ubicación

`apps/front/src/app/shared/components/app-button/`

## Estructura interna

```
app-button/
├── README.md                      # Este archivo
├── app-button.component.ts        # Componente standalone (señales)
├── app-button.component.html      # Template con pButton
├── app-button.component.css       # Estilos scoped
├── app-button.component.spec.ts   # Pruebas unitarias (vitest)
├── interfaz/
│   └── app-button.interfaz.ts     # Contratos de inputs/outputs y variantes
├── consts/
│   └── app-button.const.ts        # Valores por defecto y variantes
└── services/
    └── app-button.service.ts      # Lógica de cómputo de estilos
```

## Inputs (`input()`)

| Entrada       | Tipo                   | Por defecto | Descripción                               |
| ------------- | ---------------------- | ----------- | ----------------------------------------- |
| `label`       | `string`               | `''`        | Texto visible del botón                   |
| `icon`        | `string`               | `''`        | Ícono de PrimeIcons (ej. `pi pi-sign-in`) |
| `bgColor`     | `string`               | `#A3E635`   | Color de fondo                            |
| `textColor`   | `string`               | `#0B0F17`   | Color del texto                           |
| `borderColor` | `string`               | `''`        | Color del borde                           |
| `loading`     | `boolean`              | `false`     | Muestra estado de carga                   |
| `disabled`    | `boolean`              | `false`     | Deshabilita el botón                      |
| `buttonType`  | `'button' \| 'submit'` | `'button'`  | Tipo nativo del botón                     |
| `fullWidth`   | `boolean`              | `false`     | Expande al 100% del ancho                 |
| `rounded`     | `boolean`              | `false`     | Estilo píldora (`9999px`)                 |
| `glow`        | `boolean`              | `false`     | Resplandor suave para acción primaria     |
| `iconColor`   | `string`               | `''`        | Color personalizado del ícono             |
| `svgIcon`     | `'' \| 'fingerprint'`  | `''`        | Ícono SVG integrado                       |

## Outputs (`model()` / `output()`)

| Salida    | Tipo                 | Descripción                               |
| --------- | -------------------- | ----------------------------------------- |
| `onClick` | `model<boolean>`     | Emite `true` al hacer clic                |
| `clicked` | `output<MouseEvent>` | Emite el evento de clic en cada pulsación |

## Variantes (`AppButtonVariant`)

`primary`, `secondary`, `danger`, `ghost`. Se resuelven mediante `APP_BUTTON_VARIANTS`.

## Ejemplo de uso

```html
<app-button
  label="Ingresar"
  icon="pi pi-sign-in"
  [bgColor]="'#A3E635'"
  [textColor]="'#0B0F17'"
  [disabled]="false"
  [(onClick)]="isClicked"
></app-button>
```

## Reglas de creación de componentes reutilizables

Consulta la sección **"Componentes reutilizables (shared/components)"** en `AGENTS.md`.
