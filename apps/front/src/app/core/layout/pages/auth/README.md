# `<app-auth>` — Página de Autenticación y Registro

## Propósito

Punto de entrada de **CanchApp** para el módulo de acceso (HU-01 a HU-06): inicio de sesión con correo y contraseña, ingreso federado con Google, acceso rápido biométrico, recuperación de contraseña, registro de usuario con selección de rol y exploración sin cuenta (visitante).

## Ubicación

`apps/front/src/app/core/layout/pages/auth/`

## Estructura interna

```
auth/
├── README.md                 # Documentación de la página
├── auth.component.ts         # Componente standalone Angular 22 (señales + FormGroup)
├── auth.component.html       # Template alineado al mockup dark-mode
├── auth.component.css        # Estilos scoped (< 4 kB)
├── auth.component.spec.ts    # Pruebas unitarias (Vitest)
├── consts/
│   └── auth.const.ts         # Tokens, textos exactos (CA-01 a CA-06), regex y presets
├── interfaz/
│   └── auth.interfaz.ts      # Contratos de estado, usuario, modal y resultados
└── services/
    └── auth.service.ts       # Validadores, bloqueo 15 min, biometría, Google y visitante
```

## Componentes reutilizables integrados

| Componente            | Uso en la página                                                               |
| --------------------- | ------------------------------------------------------------------------------ |
| `<app-slot-grid>`     | Selector tipo píldora `Ingresar` / `Registrarse` y selector de rol en registro |
| `<app-button>`        | Botón de Google, acción primaria `Ingresar` / `Registrarse` y biometría        |
| `<app-form-field>`    | Campos reactivos de nombre, correo electrónico y contraseña con íconos         |
| `<app-status-banner>` | Alertas de validación (`CA-02.4`), bloqueo (`CA-02.5`), éxito y avisos         |
| `<app-confirm-modal>` | Flujos interactivos de Google, lector biométrico y recuperación de contraseña  |

## Ruta

Registrada en `apps/front/src/app/app.routes.ts`:

```ts
{ path: 'auth', component: AuthComponent }
```

## Usuario de prueba incluido

- Correo: `deportista@canchapp.com`
- Contraseña: `CanchApp1`
