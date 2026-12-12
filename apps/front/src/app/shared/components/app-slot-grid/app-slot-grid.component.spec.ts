import { describe, it, expect, beforeEach } from 'vitest';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { AppSlotGrid } from './app-slot-grid.component';

describe('AppSlotGrid', () => {
  let fixture: ComponentFixture<AppSlotGrid>;
  let component: AppSlotGrid;

  beforeEach(() => {
    fixture = TestBed.createComponent(AppSlotGrid);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should calculate rows correctly', () => {
    fixture.componentRef.setInput('items', [
      { label: 'A', value: 'A' },
      { label: 'B', value: 'B' },
      { label: 'C', value: 'C' },
      { label: 'D', value: 'D' },
    ]);
    fixture.componentRef.setInput('columns', 2);
    fixture.detectChanges();
    expect(component.rows()).toBe(2);
  });

  it('should select single item', () => {
    fixture.componentRef.setInput('items', [{ label: 'A', value: 'A' }]);
    fixture.componentRef.setInput('multiple', false);
    fixture.detectChanges();
    component.onItemSelect('A');
    expect(component.selectionChange()).toBe('A');
  });

  it('should toggle multiple selection', () => {
    fixture.componentRef.setInput('items', [
      { label: 'A', value: 'A' },
      { label: 'B', value: 'B' },
    ]);
    fixture.componentRef.setInput('multiple', true);
    fixture.detectChanges();
    component.onItemSelect('A');
    component.onItemSelect('B');
    expect((component.selectionChange() as unknown[]).length).toBe(2);
  });
});
