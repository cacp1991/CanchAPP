# `<app-bottom-nav>` — Barra de navegación inferior persistente

## Propósito

Componente envoltorio sobre `p-menubar` / barra fija que implementa la navegación persistente inferior (Inicio, Explorar, Reservas, Perfil/Admin) en todas las vistas autenticadas. Incluye `p-badge` de notificaciones y ocultado del ítem Admin para usuarios no administradores. Es uno de los 7 componentes reutilizables del documento de especificación de interfaces.

## Ubicación

`apps/front/src/app/shared/components/app-bottom-nav/`

## Estructura interna

```
app-bottom-nav/
├── README.md
├── app-bottom-nav.component.ts
├── app-bottom-nav.component.html
├── app-bottom-nav.component.css
├── app-bottom-nav.component.spec.ts
├── interfaz/app-bottom-nav.interfaz.ts
├── consts/app-bottom-nav.const.ts
└── services/app-bottom-nav.service.ts
```

## Inputs (`input()`)

| Entrada       | Tipo                  | Por defecto | Descripción                            |
| ------------- | --------------------- | ----------- | -------------------------------------- |
| `activeRoute` | `string`              | `'/'`       | Ruta activa actual                     |
| `activeColor` | `string`              | `#A3E635`   | Color de la ruta activa                |
| `isAdmin`     | `boolean`             | `false`     | Si el usuario es administrador         |
| `unreadCount` | `number`              | `0`         | Contador de notificaciones no leídas   |
| `variant`     | `'bar' \| 'floating'` | `'bar'`     | Barra fija inferior o cápsula flotante |

## Outputs (`model()` / `output()`)

| Salida          | Tipo             | Descripción                       |
| --------------- | ---------------- | --------------------------------- |
| `routeChange`   | `model<string>`  | Emite la ruta seleccionada        |
| `routeSelected` | `output<string>` | Evento de navegación seleccionado |

## Ítems predeterminados

`Inicio`, `Explorar`, `Reservas`, `Perfil` (este último solo visible si `isAdmin` es `true`).

## Ejemplo de uso

```html
<app-bottom-nav
  activeRoute="/reservas"
  [isAdmin]="userIsAdmin"
  [unreadCount]="3"
  (routeChange)="onRouteChange($event)"
></app-bottom-nav>
```

## Reglas de creación

Consulta la sección **"Componentes reutilizables (shared/components)"** en `AGENTS.md`.
