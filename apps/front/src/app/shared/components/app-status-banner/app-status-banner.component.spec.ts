import { describe, it, expect, beforeEach, vi } from 'vitest';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { AppStatusBanner } from './app-status-banner.component';

describe('AppStatusBanner', () => {
  let fixture: ComponentFixture<AppStatusBanner>;
  let component: AppStatusBanner;

  beforeEach(() => {
    fixture = TestBed.createComponent(AppStatusBanner);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should render title and detail', () => {
    fixture.componentRef.setInput('title', 'Reserva confirmada');
    fixture.componentRef.setInput('detail', 'Tu cancha está lista');
    fixture.detectChanges();

    const title: HTMLElement =
      fixture.nativeElement.querySelector('.banner-title');
    const detail: HTMLElement =
      fixture.nativeElement.querySelector('.banner-detail');
    expect(title.textContent).toContain('Reserva confirmada');
    expect(detail.textContent).toContain('Tu cancha está lista');
  });

  it('should hide parenthetical content in rendered notifications', () => {
    fixture.componentRef.setInput('title', 'Reserva cancelada (RES-988418)');
    fixture.componentRef.setInput(
      'detail',
      'Horario liberado (Sede Norte) correctamente.',
    );
    fixture.detectChanges();

    const title: HTMLElement =
      fixture.nativeElement.querySelector('.banner-title');
    const detail: HTMLElement =
      fixture.nativeElement.querySelector('.banner-detail');
    expect(title.textContent?.trim()).toBe('Reserva cancelada');
    expect(detail.textContent?.trim()).toBe('Horario liberado correctamente.');
  });

  it('should detect alert when accentColor is yellow', () => {
    fixture.componentRef.setInput('accentColor', '#EAB308');
    expect(component.isAlert()).toBe(true);
  });

  it('should emit onClose and closed when close() is called', () => {
    const setSpy = vi.spyOn(component.onClose, 'set');
    const closedSpy = vi.spyOn(component.closed, 'emit');
    component.close();
    expect(setSpy).toHaveBeenCalledWith(true);
    expect(closedSpy).toHaveBeenCalled();
  });
});
