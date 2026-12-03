# Core API (`core/api`)

Capa centralizada de integración HTTP entre el frontend Angular 22 y las **13 APIs REST** de NestJS + TypeORM alineadas con el diagrama MER (claves `UUID`).

## Estructura

- `consts/api.const.ts`: `InjectionToken` `API_BASE_URL` (por defecto `'/api'`) y el mapa `API_ENDPOINTS` con las 13 rutas del backend.
- `interfaz/api.interfaz.ts`: Contratos TypeScript en `snake_case` equivalentes a las 13 entidades físicas de PostgreSQL (`users`, `user_biometric_devices`, `password_reset_tokens`, `disciplines`, `venues`, `courts`, `reservations`, `payments`, `notifications`, `open_matches`, `open_match_participants`, `tournaments`, `tournament_enrollments`).
- `services/canchapp-api.service.ts`: Servicio singleton (`providedIn: 'root'`) basado en `HttpClient` y `inject()` para consumir cada recurso y operación del backend.
- `services/canchapp-api.service.spec.ts`: Pruebas unitarias Vitest que validan rutas, parámetros y métodos HTTP.
