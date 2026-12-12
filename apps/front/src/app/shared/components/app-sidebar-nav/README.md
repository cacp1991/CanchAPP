# `<app-sidebar-nav>` — Menú lateral compartido para escritorio

## Propósito

Componente reutilizable de navegación lateral (`>= 1024px`) con la estética unificada de barra oscura (`#0f1420`), badge `C` en verde lima y estado activo/hover con texto e ícono en `#a3e635` sobre fondo `#172033`.

## Orden de navegación por defecto

1. **Inicio** (`/explorar`)
2. **Mis reservas** (`/reservas`)
3. **Partidos abiertos** (`/partidos`)
4. **Reservar** (`/reservar`)
5. **Torneos** (`/torneos`)
6. **Administración** (`/admin`)

## Inputs (`input()`)

| Entrada       | Tipo                  | Por defecto             | Descripción                                               |
| ------------- | --------------------- | ----------------------- | --------------------------------------------------------- |
| `activeRoute` | `string`              | `''`                    | Ruta activa actual para resaltar el ítem correspondiente  |
| `subtitle`    | `string`              | `'Comunidad Deportiva'` | Subtítulo bajo la marca CanchApp                          |
| `items`       | `AppSidebarNavItem[]` | `APP_SIDEBAR_NAV_ITEMS` | Lista parametrizable de enlaces                           |
| `requireAuth` | `boolean`             | `false`                 | Oculta el menú si no hay sesión iniciada cuando es `true` |

## Outputs (`output()`)

| Salida          | Tipo             | Descripción                              |
| --------------- | ---------------- | ---------------------------------------- |
| `routeSelected` | `output<string>` | Emite la ruta seleccionada al hacer clic |

## Ejemplo de uso

```html
<app-sidebar-nav activeRoute="/torneos" />
```
