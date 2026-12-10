export interface PaginationQuery {
  page?: number;
  limit?: number;
}

export const DEFAULT_PAGE_SIZE = 6;
export const MAX_PAGE_SIZE = 50;

/**
 * Convierte parámetros de consulta `page` y `limit` a enteros positivos opcionales.
 */
export function parsePaginationQuery(
  page?: string,
  limit?: string,
): PaginationQuery {
  const result: PaginationQuery = {};
  if (page !== undefined && page !== '') {
    const parsedPage = Number.parseInt(page, 10);
    if (Number.isFinite(parsedPage) && parsedPage > 0) {
      result.page = parsedPage;
    }
  }
  if (limit !== undefined && limit !== '') {
    const parsedLimit = Number.parseInt(limit, 10);
    if (Number.isFinite(parsedLimit) && parsedLimit > 0) {
      result.limit = parsedLimit;
    }
  }
  return result;
}

/**
 * Construye opciones `{ skip, take }` de TypeORM solo cuando el cliente solicita paginación,
 * manteniendo compatibilidad total con consumidores que esperan el listado completo.
 */
export function buildPaginationFindOptions(query?: PaginationQuery): {
  skip?: number;
  take?: number;
} {
  if (!query || (query.page === undefined && query.limit === undefined)) {
    return {};
  }
  const safeLimit = Math.max(
    1,
    Math.min(MAX_PAGE_SIZE, query.limit ?? DEFAULT_PAGE_SIZE),
  );
  const safePage = Math.max(1, query.page ?? 1);
  return {
    skip: (safePage - 1) * safeLimit,
    take: safeLimit,
  };
}
