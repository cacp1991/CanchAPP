import { describe, it, expect, beforeEach, vi } from 'vitest';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { AppBottomNav } from './app-bottom-nav.component';

describe('AppBottomNav', () => {
  let fixture: ComponentFixture<AppBottomNav>;
  let component: AppBottomNav;

  beforeEach(() => {
    fixture = TestBed.createComponent(AppBottomNav);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should filter admin items when isAdmin is false', () => {
    fixture.componentRef.setInput('isAdmin', false);
    fixture.detectChanges();
    const adminItems = component.items().filter((i) => i.adminOnly);
    expect(adminItems.length).toBe(0);
  });

  it('should include admin items when isAdmin is true', () => {
    fixture.componentRef.setInput('isAdmin', true);
    fixture.detectChanges();
    const adminItems = component.items().filter((i) => i.adminOnly);
    expect(adminItems.length).toBeGreaterThan(0);
  });

  it('should emit routeChange and routeSelected when item is selected', () => {
    const setSpy = vi.spyOn(component.routeChange, 'set');
    const selectedSpy = vi.spyOn(component.routeSelected, 'emit');
    component.onItemSelect('/explorar');
    expect(setSpy).toHaveBeenCalledWith('/explorar');
    expect(selectedSpy).toHaveBeenCalledWith('/explorar');
  });

  it('should detect active route correctly', () => {
    fixture.componentRef.setInput('activeRoute', '/reservas');
    expect(component.isItemActive('/reservas')).toBe(true);
    expect(component.isItemActive('/explorar')).toBe(false);
  });
});
