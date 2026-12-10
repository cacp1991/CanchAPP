import '@angular/compiler';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { describe, expect, it } from 'vitest';
import { AppPagination } from './app-pagination.component';
import {
  AppPaginationService,
  paginateItems,
} from './services/app-pagination.service';

describe('AppPagination', () => {
  it('corta elementos correctamente con paginateItems y acota páginas inválidas', () => {
    const items = [1, 2, 3, 4, 5, 6, 7, 8];
    expect(paginateItems([], 1, 6)).toEqual([]);
    expect(paginateItems(items, 1, 6)).toEqual([1, 2, 3, 4, 5, 6]);
    expect(paginateItems(items, 2, 6)).toEqual([7, 8]);
    expect(paginateItems(items, 99, 6)).toEqual([7, 8]);
    expect(paginateItems(items, 0, 3)).toEqual([1, 2, 3]);
  });

  it('calcula estado de paginación con elipsis cuando supera maxVisiblePages', () => {
    const service = new AppPaginationService();
    const compact = service.computeState(60, 5, 6, 5);
    expect(compact.totalPages).toBe(10);
    expect(compact.startItem).toBe(25);
    expect(compact.endItem).toBe(30);
    expect(compact.pages).toContain('ellipsis');
    expect(compact.hasPrevious).toBe(true);
    expect(compact.hasNext).toBe(true);

    const empty = service.computeState(0, 1, 6, 5);
    expect(empty.startItem).toBe(0);
    expect(empty.endItem).toBe(0);
    expect(empty.pages).toEqual([1]);
  });

  it('oculta la barra si totalItems <= pageSize y navega entre páginas cuando hay más', () => {
    const fixture: ComponentFixture<AppPagination> = TestBed.configureTestingModule(
      {
        imports: [AppPagination],
      },
    ).createComponent(AppPagination);

    fixture.componentRef.setInput('totalItems', 5);
    fixture.componentRef.setInput('pageSize', 6);
    fixture.detectChanges();
    expect(
      fixture.nativeElement.querySelector('.pagination-bar'),
    ).toBeNull();

    fixture.componentRef.setInput('totalItems', 14);
    fixture.componentRef.setInput('pageSize', 6);
    fixture.componentRef.setInput('itemLabel', 'partidos');
    fixture.detectChanges();

    const summary = fixture.nativeElement.querySelector('.pagination-summary');
    expect(summary?.textContent).toContain('1–6');
    expect(summary?.textContent).toContain('14');
    expect(summary?.textContent).toContain('partidos');

    const comp = fixture.componentInstance;
    comp.next();
    fixture.detectChanges();
    expect(comp.page()).toBe(2);

    comp.goToPage(3);
    fixture.detectChanges();
    expect(comp.page()).toBe(3);

    comp.previous();
    fixture.detectChanges();
    expect(comp.page()).toBe(2);
  });
});
