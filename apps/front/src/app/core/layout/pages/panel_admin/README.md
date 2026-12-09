# `<app-panel-admin>` — Panel Exclusivo de Administración del Club

## Propósito

Pantalla exclusiva para el rol **Administrador de Club** (`CA-15.4`) que implementa los formularios reactivos de **HU-15 (Registrar cancha, horarios y tarifas)** y **HU-16 (Crear un torneo entre 2 y 64 cupos)**, junto con un modal de resumen de catálogo publicado y navegación inferior flotante.

## Ubicación

`apps/front/src/app/core/layout/pages/panel_admin/`

## Estructura interna

```
panel_admin/
├── README.md                      # Documentación de la página
├── panel-admin.component.ts       # Componente standalone Angular 22 (señales + FormGroup)
├── panel-admin.component.html     # Template responsive fiel al mockup
├── panel-admin.component.css      # Estilos scoped (< 4 kB)
├── panel-admin.component.spec.ts  # Pruebas unitarias (Vitest)
├── consts/
│   └── panel-admin.const.ts       # 10 disciplinas, textos exactos, límites y errores
├── interfaz/
│   └── panel-admin.interfaz.ts    # Contratos de canchas, torneos, banners y resultados
└── services/
    └── panel-admin.service.ts     # Validadores y registro en memoria de canchas/torneos
```

## Componentes reutilizables integrados

| Componente            | Uso en la página                                                                |
| --------------------- | ------------------------------------------------------------------------------- |
| `<app-form-field>`    | Campos de texto, número, selector de 10 disciplinas y fecha futura (`dd/mm/yy`) |
| `<app-status-banner>` | Confirmaciones (`Cancha guardada`, `Torneo publicado...`) y errores de negocio  |
| `<app-button>`        | Acciones principales `Guardar cancha` y `Publicar torneo`                       |
| `<app-confirm-modal>` | Modal de `Ver catálogo` con el resumen de canchas y torneos creados             |
| `<app-bottom-nav>`    | Barra inferior flotante con ítem de Perfil/Admin activo                         |

## Rutas

Registrada en `apps/front/src/app/app.routes.ts`:

```ts
{ path: 'admin', loadComponent: ... }
{ path: 'panel-admin', redirectTo: '/admin', pathMatch: 'full' }
```
