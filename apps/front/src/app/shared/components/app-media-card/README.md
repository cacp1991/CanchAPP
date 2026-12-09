# `<app-media-card>` — Tarjeta multimedia para disciplinas, sedes, partidos y torneos

## Propósito

Componente envoltorio sobre `p-card` + `p-tag` que renderiza tarjetas de 10 disciplinas, sedes GPS, mis reservas, partidos y torneos. Es uno de los 7 componentes reutilizables del documento de especificación de interfaces.

## Ubicación

`apps/front/src/app/shared/components/app-media-card/`

## Estructura interna

```
app-media-card/
├── README.md
├── app-media-card.component.ts
├── app-media-card.component.html
├── app-media-card.component.css
├── app-media-card.component.spec.ts
├── interfaz/app-media-card.interfaz.ts
├── consts/app-media-card.const.ts
└── services/app-media-card.service.ts
```

## Inputs (`input()`)

| Entrada            | Tipo                                                                                                       | Por defecto    | Descripción                                         |
| ------------------ | ---------------------------------------------------------------------------------------------------------- | -------------- | --------------------------------------------------- |
| `variant`          | `'discipline' \| 'venue' \| 'match' \| 'match-hero' \| 'tournament' \| 'tournament-hero' \| 'reservation'` | `'discipline'` | Variante visual                                     |
| `title`            | `string`                                                                                                   | `''`           | Título de la tarjeta                                |
| `subtitle`         | `string`                                                                                                   | `''`           | Subtítulo                                           |
| `imageUrl`         | `string`                                                                                                   | `''`           | URL de la imagen                                    |
| `badgeText`        | `string`                                                                                                   | `''`           | Texto del badge                                     |
| `badgeColor`       | `string`                                                                                                   | `#94A3B8`      | Color del badge                                     |
| `actionLabel`      | `string`                                                                                                   | `''`           | Etiqueta del botón de acción                        |
| `eyebrow`          | `string`                                                                                                   | `''`           | Código/disciplina superior (variante `reservation`) |
| `highlightText`    | `string`                                                                                                   | `''`           | Texto destacado en verde lima (ej. precio COP)      |
| `badgeBgColor`     | `string`                                                                                                   | `''`           | Fondo personalizado del badge                       |
| `badgeTextColor`   | `string`                                                                                                   | `''`           | Color del texto del badge                           |
| `badgeBorderColor` | `string`                                                                                                   | `''`           | Color del borde del badge                           |

## Outputs (`model()` / `output()`)

| Salida          | Tipo             | Descripción                   |
| --------------- | ---------------- | ----------------------------- |
| `onAction`      | `model<boolean>` | Emite `true` al pulsar acción |
| `actionClicked` | `output<void>`   | Emite evento al pulsar acción |

## Variantes predefinidas

`discipline`, `venue`, `match`, `tournament` con colores de badge distintos.

## Ejemplo de uso

```html
<app-media-card
  variant="discipline"
  title="Pádel"
  imageUrl="assets/padel.jpg"
  badgeText="10 sedes"
  actionLabel="Ver sedes"
  (onAction)="onViewVenues()"
></app-media-card>
```

## Reglas de creación

Consulta la sección **"Componentes reutilizables (shared/components)"** en `AGENTS.md`.
