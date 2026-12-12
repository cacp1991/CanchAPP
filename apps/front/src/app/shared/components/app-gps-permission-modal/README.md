# AppGpsPermissionModal (`app-gps-permission-modal`)

Modal standalone bloqueante a pantalla completa que exige permiso de geolocalización (GPS) al iniciar sesión en CanchApp. Mientras el usuario no otorgue el permiso en el navegador, impide interactuar con el resto de la aplicación.

## Inputs

| Input | Tipo | Por defecto | Descripción |
| --- | --- | --- | --- |
| `status` | `GpsPermissionStatus` | `'prompt'` | Estado actual del permiso (`unknown`, `checking`, `prompt`, `granted`, `denied`, `unsupported`). |
| `errorMessage` | `string \| null` | `null` | Mensaje de error o instrucción cuando el permiso fue rechazado o falló. |

## Outputs

| Output | Payload | Descripción |
| --- | --- | --- |
| `requestPermission` | `void` | Se emite cuando el usuario pulsa el botón para activar o reintentar el permiso GPS. |
| `logoutRequested` | `void` | Se emite cuando el usuario pulsa "Cerrar sesión" para salir sin otorgar GPS. |

## Ejemplo de uso

```html
@if (showGpsGate()) {
  <app-gps-permission-modal
    [status]="gps.status()"
    [errorMessage]="gps.errorMessage()"
    (requestPermission)="onRequestGpsPermission()"
    (logoutRequested)="onGpsLogout()"
  ></app-gps-permission-modal>
}
```
