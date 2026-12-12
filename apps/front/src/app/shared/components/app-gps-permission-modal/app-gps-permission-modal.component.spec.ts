import { ComponentFixture, TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AppGpsPermissionModal } from './app-gps-permission-modal.component';
import { AppGpsPermissionModalService } from './services/app-gps-permission-modal.service';

describe('AppGpsPermissionModal', () => {
  let fixture: ComponentFixture<AppGpsPermissionModal>;
  let component: AppGpsPermissionModal;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [AppGpsPermissionModal],
    }).compileComponents();

    fixture = TestBed.createComponent(AppGpsPermissionModal);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('renders prompt state and emits requestPermission / logoutRequested', () => {
    const reqSpy = vi.spyOn(component.requestPermission, 'emit');
    const logoutSpy = vi.spyOn(component.logoutRequested, 'emit');

    expect(fixture.nativeElement.textContent).toContain(
      'Activa el acceso al GPS para continuar',
    );
    expect(fixture.nativeElement.textContent).toContain(
      'Permitir acceso al GPS',
    );

    component.onRequestPermission();
    expect(reqSpy).toHaveBeenCalledTimes(1);

    const logoutBtn: HTMLButtonElement =
      fixture.nativeElement.querySelector('.gps-gate-logout');
    logoutBtn.click();
    expect(logoutSpy).toHaveBeenCalledTimes(1);
  });

  it('shows warning banner on denied state and blocks action while checking or unsupported', () => {
    const reqSpy = vi.spyOn(component.requestPermission, 'emit');

    fixture.componentRef.setInput('status', 'denied');
    fixture.componentRef.setInput(
      'errorMessage',
      'Activa el GPS en los permisos del navegador.',
    );
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain(
      'Permiso de ubicación requerido',
    );
    expect(fixture.nativeElement.textContent).toContain(
      'Reintentar permiso GPS',
    );

    fixture.componentRef.setInput('status', 'checking');
    fixture.detectChanges();
    component.onRequestPermission();
    expect(reqSpy).not.toHaveBeenCalled();

    fixture.componentRef.setInput('status', 'unsupported');
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('GPS no disponible');
    component.onRequestPermission();
    expect(reqSpy).not.toHaveBeenCalled();
  });
});

describe('AppGpsPermissionModalService', () => {
  const service = new AppGpsPermissionModalService();

  it('resolves view states for prompt, checking, denied, and unsupported', () => {
    expect(service.resolveViewState('prompt', null).actionDisabled).toBe(false);
    expect(service.resolveViewState('checking', null).actionDisabled).toBe(
      true,
    );
    expect(service.resolveViewState('denied', null).bannerTitle).toContain(
      'Permiso de ubicación requerido',
    );
    expect(service.resolveViewState('unsupported', null).actionDisabled).toBe(
      true,
    );
  });
});
