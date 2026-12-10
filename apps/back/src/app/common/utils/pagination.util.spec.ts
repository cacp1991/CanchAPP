import { describe, expect, it } from 'vitest';
import {
  buildPaginationFindOptions,
  DEFAULT_PAGE_SIZE,
  MAX_PAGE_SIZE,
  parsePaginationQuery,
} from './pagination.util';

describe('pagination.util', () => {
  it('parsea page y limit válidos e ignora valores vacíos o inválidos', () => {
    expect(parsePaginationQuery()).toEqual({});
    expect(parsePaginationQuery('', '0')).toEqual({});
    expect(parsePaginationQuery('abc', '-3')).toEqual({});
    expect(parsePaginationQuery('2', '12')).toEqual({ page: 2, limit: 12 });
  });

  it('construye skip/take solo cuando se solicita paginación y acota límites', () => {
    expect(buildPaginationFindOptions()).toEqual({});
    expect(buildPaginationFindOptions({})).toEqual({});

    expect(buildPaginationFindOptions({ page: 1 })).toEqual({
      skip: 0,
      take: DEFAULT_PAGE_SIZE,
    });
    expect(buildPaginationFindOptions({ page: 3, limit: 10 })).toEqual({
      skip: 20,
      take: 10,
    });
    expect(buildPaginationFindOptions({ page: 0, limit: 500 })).toEqual({
      skip: 0,
      take: MAX_PAGE_SIZE,
    });
  });
});
