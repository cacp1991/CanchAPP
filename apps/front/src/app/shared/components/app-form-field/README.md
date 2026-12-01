# `<app-form-field>` — Wrapper unificado de controles de formulario PrimeNG

## Propósito
Componente envoltorio que estandariza los campos de formulario reactivos (`pInputText`, `p-password`, `p-inputnumber`, `p-datepicker`, `p-select`) en toda la aplicación CanchApp. Es uno de los 7 componentes reutilizables definidos en el documento de especificación de interfaces.

## Ubicación
`apps/front/src/app/shared/components/app-form-field/`

## Estructura interna
```
app-form-field/
├── README.md
├── app-form-field.component.ts
├── app-form-field.component.html
├── app-form-field.component.css
├── app-form-field.component.spec.ts
├── interfaz/app-form-field.interfaz.ts
├── consts/app-form-field.const.ts
└── services/app-form-field.service.ts
```

## Inputs (`input()`)
| Entrada | Tipo | Por defecto | Descripción |
|---|---|---|---|
| `type` | `'text' \| 'password' \| 'number' \| 'date' \| 'select'` | `'text'` | Tipo de control PrimeNG |
| `label` | `string` | `''` | Etiqueta visible del campo |
| `control` | `unknown` | `undefined` | FormControl de Angular |
| `accentColor` | `string` | `#94A3B8` | Color de acento del campo |
| `minDate` | `string` | `''` | Fecha mínima (solo `date`) |
| `options` | `Array<{label,value}>` | `[]` | Opciones para `select` |
| `errorMap` | `Record<string,string>` | `{}` | Mensajes de error personalizados |

## Outputs (`model()`)
| Salida | Tipo | Descripción |
|---|---|---|
| `valueChange` | `unknown` | Emite el valor cuando cambia |

## Ejemplo de uso
```html
<app-form-field
  type="email"
  label="Correo electrónico"
  [control]="emailControl"
  [accentColor]="'#A3E635'"
  [(valueChange)]="email"
></app-form-field>
```

## Reglas de creación
Consulta la sección **"Componentes reutilizables (shared/components)"** en `AGENTS.md`.
