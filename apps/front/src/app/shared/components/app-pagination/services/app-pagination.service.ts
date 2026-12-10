import { Injectable } from '@angular/core';
import type {
  AppPaginationPageToken,
  AppPaginationState,
} from '../interfaz/app-pagination.interfaz';

/**
 * Corta un arreglo de elementos según página actual y tamaño de página,
 * acotando automáticamente la página al rango válido.
 */
export function paginateItems<T>(
  items: readonly T[],
  page: number,
  pageSize: number,
): T[] {
  if (items.length === 0) {
    return [];
  }
  const safeSize = Math.max(1, Math.floor(pageSize));
  const totalPages = Math.max(1, Math.ceil(items.length / safeSize));
  const safePage = Math.max(1, Math.min(totalPages, Math.floor(page) || 1));
  const start = (safePage - 1) * safeSize;
  return items.slice(start, start + safeSize);
}

/**
 * Servicio encargado de calcular el estado y los botones de página visibles de <app-pagination>.
 */
@Injectable()
export class AppPaginationService {
  computeState(
    totalItems: number,
    page: number,
    pageSize: number,
    maxVisiblePages: number,
  ): AppPaginationState {
    const safeTotal = Math.max(0, Math.floor(totalItems));
    const safeSize = Math.max(1, Math.floor(pageSize));
    const totalPages = Math.max(1, Math.ceil(safeTotal / safeSize));
    const currentPage = Math.max(
      1,
      Math.min(totalPages, Math.floor(page) || 1),
    );

    const startItem = safeTotal === 0 ? 0 : (currentPage - 1) * safeSize + 1;
    const endItem =
      safeTotal === 0 ? 0 : Math.min(safeTotal, currentPage * safeSize);

    return {
      currentPage,
      totalPages,
      startItem,
      endItem,
      pages: this.buildPageTokens(
        currentPage,
        totalPages,
        Math.max(3, Math.floor(maxVisiblePages)),
      ),
      hasPrevious: currentPage > 1,
      hasNext: currentPage < totalPages,
    };
  }

  private buildPageTokens(
    currentPage: number,
    totalPages: number,
    maxVisiblePages: number,
  ): AppPaginationPageToken[] {
    if (totalPages <= maxVisiblePages) {
      return Array.from({ length: totalPages }, (_, idx) => idx + 1);
    }

    const tokens: AppPaginationPageToken[] = [1];
    const windowSize = Math.max(1, maxVisiblePages - 2);
    let start = Math.max(2, currentPage - Math.floor(windowSize / 2));
    const end = Math.min(totalPages - 1, start + windowSize - 1);
    start = Math.max(2, end - windowSize + 1);

    if (start > 2) {
      tokens.push('ellipsis');
    }
    for (let p = start; p <= end; p++) {
      tokens.push(p);
    }
    if (end < totalPages - 1) {
      tokens.push('ellipsis');
    }
    tokens.push(totalPages);
    return tokens;
  }
}
