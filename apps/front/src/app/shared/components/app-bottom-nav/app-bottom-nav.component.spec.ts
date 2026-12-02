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
    component.isAdmin = false;
    fixture.detectChanges();
    const adminItems = component.items().filter((i) => i.adminOnly);
    expect(adminItems.length).toBe(0);
  });

  it('should include admin items when isAdmin is true', () => {
    component.isAdmin = true;
    fixture.detectChanges();
    const adminItems = component.items().filter((i) => i.adminOnly);
    expect(adminItems.length).toBeGreaterThan(0);
  });

  it('should emit routeChange when item is selected', () => {
    spyOn(component.routeChange, 'set');
    component.onItemSelect('/explorar');
    expect(component.routeChange.set).toHaveBeenCalledWith('/explorar');
  });

  it('should detect active route correctly', () => {
    component.activeRoute = '/reservas';
    expect(component.isItemActive('/reservas')).toBeTrue();
    expect(component.isItemActive('/explorar')).toBeFalse();
  });
});
