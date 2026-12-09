# `<app-venue-court-modal>` — Modal de Sede y Cancha desde el Mapa

## Propósito

Modal standalone reutilizable que recibe un punto `{ lat, lng }` extraído del mapa y genera datos falsos territoriales dinámicos (ciudades, municipios, veredas, corregimientos y barrios) en cada apertura, permitiendo editarlos, regenerarlos o guardarlos atómicamente en `POST /api/venues/with-court`.

## Ubicación

`apps/front/src/app/shared/components/app-venue-court-modal/`

## Inputs y Model (`input()` / `model()`)

| Entrada        | Tipo                           | Por defecto | Descripción                                   |
| -------------- | ------------------------------ | ----------- | --------------------------------------------- |
| `visible`      | `boolean`                      | `false`     | Visibilidad bidireccional del modal           |
| `point`        | `MapCoordinates \| null`       | `null`      | Coordenadas extraídas del mapa                |
| `disciplines`  | `VenueModalDisciplineOption[]` | `[]`        | Catálogo de disciplinas disponibles           |
| `mapboxToken`  | `string`                       | `''`        | Token público opcional para geocoding inverso |
| `submitting`   | `boolean`                      | `false`     | Estado de envío HTTP                          |
| `errorMessage` | `string`                       | `''`        | Mensaje de error opcional                     |

## Outputs (`output()`)

| Salida   | Tipo                           | Descripción                                |
| -------- | ------------------------------ | ------------------------------------------ |
| `saved`  | `VenueCourtModalSubmitPayload` | Emite los datos validados de sede y cancha |
| `closed` | `void`                         | Emite al cancelar o cerrar el modal        |
