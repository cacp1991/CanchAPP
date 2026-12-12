# AppPatternModal (`app-pattern-modal`)

Componente modal standalone de Angular 22 con tablero interactivo 3x3 (9 puntos) para capturar o validar el patrón biométrico de puntos de CanchApp.

## Inputs / Outputs

- `visible` (`model<boolean>`): controla la apertura/cierre bidireccional del modal.
- `mode` (`input<'register' | 'login'>`):
  - `'register'`: permite trazar o pulsar mínimo 4 puntos y emite `patternSaved` sin llamar a la API directamente.
  - `'login'`: solicita correo electrónico + patrón de puntos y valida contra `POST /api/user-biometric-devices/pattern/login`.
- `initialEmail` (`input<string>`): correo inicial precargado en modo `'login'`.
- `patternSaved` (`output<PatternSavedPayload>`): emite `{ pattern, dotsCount }` al guardar en modo registro.
- `authenticated` (`output<PatternAuthSuccessPayload>`): emite `{ user, deviceName }` tras validar en modo login.
- `fallbackToEmailCode` (`output<string>`): permite cambiar al flujo SMTP por código de 6 dígitos.
- `closed` (`output<boolean>`): se emite al cerrar el modal.
