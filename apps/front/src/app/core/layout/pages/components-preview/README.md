# `<app-components-preview>` — Página de preview de componentes reutilizables

## Propósito

Página de vitrina que integra los **7 componentes reutilizables** definidos en el documento de especificación de interfaces de CanchApp. Permite validar visualmente el correcto funcionamiento de cada wrapper antes de integrarlos en las vistas de producción (features).

## Ubicación

`apps/front/src/app/core/layout/pages/components-preview/`

## Estructura interna

```
components-preview/
├── README.md                      # Este archivo
├── components-preview.component.ts  # Componente standalone Angular 22
├── components-preview.component.html  # Template con los 7 componentes
├── components-preview.component.css   # Estilos scoped
└── components-preview.component.spec.ts   # Pruebas unitarias (vitest)
```

## Componentes integrados

| #   | Componente            | Uso en la página                                         |
| --- | --------------------- | -------------------------------------------------------- |
| 1   | `<app-button>`        | Botones primario, secundario, peligro y deshabilitado    |
| 2   | `<app-form-field>`    | Campos texto, password, date y select con validación     |
| 3   | `<app-status-banner>` | Alertas éxito, advertencia y error                       |
| 4   | `<app-media-card>`    | Tarjetas de disciplina, sede, partido y torneo           |
| 5   | `<app-slot-grid>`     | Grilla de franjas horarias seleccionables                |
| 6   | `<app-confirm-modal>` | Modal de confirmación de cancelación                     |
| 7   | `<app-bottom-nav>`    | Barra inferior de navegación con badge de notificaciones |

## Rutas

La página se registra en `apps/front/src/app/app.routes.ts`:

```ts
{ path: 'preview', component: ComponentsPreview }
```

## Ejemplo de uso

```html
<router-outlet></router-outlet>
```

Navegar a `/preview` para ver la vitrina completa.

## Reglas de creación de páginas

Consulta la sección **"Páginas y módulos del front (core/layout/pages y features/)"** en `AGENTS.md`.
