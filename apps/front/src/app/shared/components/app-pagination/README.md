# `<app-pagination>`

Barra de paginación reutilizable con tema oscuro y diseño adaptable para listados de eventos, partidos, torneos, clubes, reservas y publicaciones administrativas.

## Entradas y salidas (Signals Angular 22)

- `totalItems`: número total de registros filtrados.
- `pageSize`: cantidad de elementos por página (por defecto `6`).
- `itemLabel`: etiqueta plural mostrada en el resumen (por defecto `'elementos'`).
- `maxVisiblePages`: máximo de botones numéricos visibles antes de resumir con `…` (por defecto `5`).
- `page` (`model<number>`): página activa con enlace bidireccional `[(page)]`.

## Uso

```html
<app-pagination
  [totalItems]="filteredMatches().length"
  [pageSize]="6"
  itemLabel="partidos"
  [(page)]="currentPage"
/>
```
