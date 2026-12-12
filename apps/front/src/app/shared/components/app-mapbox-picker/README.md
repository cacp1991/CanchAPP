# `<app-mapbox-picker>` — Selector y Visor de Mapa Mapbox

## Propósito

Componente reutilizable standalone para mostrar sedes en un mapa (**modo `viewer`** en Explorar) o capturar coordenadas exactas `{ lat, lng }` haciendo clic en el mapa (**modo `picker`** en Panel Admin). Integra `mapbox-gl` cuando existe un token público válido (`pk.*`) y WebGL disponible, y provee un lienzo interactivo local con saltos por ciudad, municipio y vereda cuando no hay token o WebGL.

## Ubicación

`apps/front/src/app/shared/components/app-mapbox-picker/`

## Estructura interna

```
app-mapbox-picker/
├── README.md
├── app-mapbox-picker.component.ts
├── app-mapbox-picker.component.html
├── app-mapbox-picker.component.css
├── app-mapbox-picker.component.spec.ts
├── interfaz/app-mapbox-picker.interfaz.ts
├── consts/app-mapbox-picker.const.ts
└── services/app-mapbox-picker.service.ts
```

## Inputs y Model (`input()` / `model()`)

| Entrada         | Tipo                     | Por defecto                    | Descripción                                  |
| --------------- | ------------------------ | ------------------------------ | -------------------------------------------- |
| `mode`          | `'picker' \| 'viewer'`   | `'picker'`                     | Modo selector de punto o visor de sedes      |
| `center`        | `MapCoordinates`         | `{ lat: 4.667, lng: -74.054 }` | Centro inicial del mapa                      |
| `zoom`          | `number`                 | `12`                           | Nivel de zoom inicial                        |
| `markers`       | `MapVenueMarker[]`       | `[]`                           | Marcadores de sedes existentes               |
| `mapboxToken`   | `string`                 | `''`                           | Token público Mapbox (`pk.*`) opcional       |
| `height`        | `string`                 | `'340px'`                      | Altura del contenedor del mapa               |
| `selectedPoint` | `MapCoordinates \| null` | `null`                         | Punto seleccionado bidireccional (`model()`) |

## Outputs (`output()`)

| Salida             | Tipo             | Descripción                                                   |
| ------------------ | ---------------- | ------------------------------------------------------------- |
| `pointSelected`    | `MapCoordinates` | Emite `{ lat, lng }` al hacer clic en el mapa                 |
| `markerSelected`   | `MapVenueMarker` | Emite la sede seleccionada al hacer clic en un marcador       |
| `locationResolved` | `MapCoordinates` | Emite `{ lat, lng }` cuando el usuario pulsa **Mi ubicación** |

## Ejemplo de uso

```html
<app-mapbox-picker
  mode="picker"
  [markers]="venueMarkers()"
  (pointSelected)="onMapPointSelected($event)"
/>
```
