/**
 * Contratos TypeScript para el componente reutilizable <app-pagination>.
 */

export interface AppPaginationInputs {
  totalItems: number;
  pageSize: number;
  itemLabel: string;
  maxVisiblePages: number;
}

export type AppPaginationPageToken = number | 'ellipsis';

export interface AppPaginationState {
  currentPage: number;
  totalPages: number;
  startItem: number;
  endItem: number;
  pages: AppPaginationPageToken[];
  hasPrevious: boolean;
  hasNext: boolean;
}
