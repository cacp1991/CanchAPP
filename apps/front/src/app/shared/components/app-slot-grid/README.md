# `<app-slot-grid>` — Grilla de franjas horarias y pestañas

## Propósito

Componente envoltorio sobre `p-selectbutton` que renderiza pestañas (Ingresar/Registrarse), selector de rol y grilla de franjas horarias disponibles/ocupadas. Es uno de los 7 componentes reutilizables del documento de especificación de interfaces.

## Ubicación

`apps/front/src/app/shared/components/app-slot-grid/`

## Estructura interna

```
app-slot-grid/
├── README.md
├── app-slot-grid.component.ts
├── app-slot-grid.component.html
├── app-slot-grid.component.css
├── app-slot-grid.component.spec.ts
├── interfaz/app-slot-grid.interfaz.ts
├── consts/app-slot-grid.const.ts
└── services/app-slot-grid.service.ts
```

## Inputs (`input()`)

| Entrada           | Tipo                             | Por defecto | Descripción                                |
| ----------------- | -------------------------------- | ----------- | ------------------------------------------ |
| `items`           | `Array<{label,value,disabled?}>` | `[]`        | Ítems de la grilla                         |
| `columns`         | `number`                         | `3`         | Número de columnas                         |
| `activeBgColor`   | `string`                         | `#A3E635`   | Color de fondo del ítem activo             |
| `activeTextColor` | `string`                         | `#0B0F17`   | Color del texto del ítem activo            |
| `multiple`        | `boolean`                        | `false`     | Selección múltiple                         |
| `variant`         | `'grid' \| 'pill'`               | `'grid'`    | Variante de grilla o selector tipo píldora |

## Outputs (`model()`)

| Salida            | Tipo                        | Descripción                            |
| ----------------- | --------------------------- | -------------------------------------- |
| `selectionChange` | `unknown \| Array<unknown>` | Emite el valor o valores seleccionados |

## Ejemplo de uso

```html
<app-slot-grid
  [items]="hourSlots"
  [columns]="3"
  activeBgColor="#A3E635"
  [(selectionChange)]="selectedHour"
></app-slot-grid>
```

## Franjas predeterminadas

Se incluye `APP_SLOT_GRID_DEFAULT_SLOTS` con franjas de 06:00 a 22:00.

## Reglas de creación

Consulta la sección **"Componentes reutilizables (shared/components)"** en `AGENTS.md`.
