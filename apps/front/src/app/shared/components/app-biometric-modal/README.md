# `<app-biometric-modal>` — Lector biométrico WebAuthn (Huella / Face ID + confirmación SMTP)

## Propósito

Componente reutilizable para habilitar el registro (enrolamiento) e inicio de sesión biométrico mediante el estándar **WebAuthn / Passkeys** (`@simplewebauthn/browser`), usando huella digital o reconocimiento facial nativo del dispositivo, confirmación por código de 6 dígitos enviado vía SMTP y bloqueo estricto tras 3 intentos fallidos en el servidor.

## Ubicación

`apps/front/src/app/shared/components/app-biometric-modal/`

## Estructura interna

```
app-biometric-modal/
├── README.md
├── app-biometric-modal.component.ts
├── app-biometric-modal.component.html
├── app-biometric-modal.component.css
├── app-biometric-modal.component.spec.ts
├── interfaz/app-biometric-modal.interfaz.ts
├── consts/app-biometric-modal.const.ts
└── services/app-biometric-modal.service.ts
```

## Entradas y salidas (Señales Angular 22)

| Nombre                           | Tipo                          | Descripción                                                                    |
| -------------------------------- | ----------------------------- | ------------------------------------------------------------------------------ |
| `visible` (`model`)              | `boolean`                     | Visibilidad bidireccional del modal                                            |
| `initialEmail` (`input`)         | `string`                      | Correo inicial sugerido desde el formulario de login                           |
| `authenticated` (`output`)       | `BiometricAuthSuccessPayload` | Emite el usuario autenticado y el dispositivo tras verificar la firma WebAuthn |
| `fallbackToEmailCode` (`output`) | `string`                      | Emite el correo actual para alternar al acceso por código SMTP de 6 dígitos    |
| `closed` (`output`)              | `boolean`                     | Emite `true` al cerrar el modal                                                |

## Ejemplo de uso

```html
<app-biometric-modal
  [(visible)]="showBiometricOverlay"
  [initialEmail]="loginForm.controls.email.value"
  (authenticated)="onBiometricAuthenticated($event)"
  (fallbackToEmailCode)="onBiometricFallbackToEmail($event)"
/>
```
