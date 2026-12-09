# `<app-components-password-recovery>` — Recuperar contraseña (HU-05)

## Propósito

Página de recuperación de contraseña en dos pasos (**HU-05**, criterios `CA-05.1` a `CA-05.6`): solicitud de enlace temporal válido por 30 minutos con mensaje neutro (`CA-05.3`) y creación de nueva contraseña alfanumérica de 8 a 16 caracteres (`CA-05.4`) con enlace directo a `/auth` (`CA-05.6`).

## Ubicación

`apps/front/src/app/core/layout/pages/components-password-recovery/`

## Estructura interna

```
components-password-recovery/
├── README.md
├── components-password-recovery.component.ts
├── components-password-recovery.component.html
├── components-password-recovery.component.css
├── components-password-recovery.component.spec.ts
├── consts/
│   └── components-password-recovery.const.ts
├── interfaz/
│   └── components-password-recovery.interfaz.ts
└── services/
    └── components-password-recovery.service.ts
```

## Componentes reutilizables integrados

| Componente            | Uso en la página                                                                 |
| --------------------- | -------------------------------------------------------------------------------- |
| `<app-form-field>`    | Correo electrónico (Paso 1) y campos de contraseña con máscara (Paso 2)          |
| `<app-button>`        | Botones `Enviar enlace` y `Guardar nueva contraseña`                             |
| `<app-status-banner>` | Mensaje neutro (`CA-05.3`) y confirmación con acción `Ir a Ingresar` (`CA-05.6`) |

## Rutas

Registradas en `apps/front/src/app/app.routes.ts`:

```ts
{ path: 'auth/recuperar', loadComponent: ... }
{ path: 'password-recovery', redirectTo: '/auth/recuperar', pathMatch: 'full' }
```
