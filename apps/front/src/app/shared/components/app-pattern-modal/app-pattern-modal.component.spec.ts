import { HttpErrorResponse } from '@angular/common/http';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { of, throwError } from 'rxjs';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { CanchappApiService } from '../../../core/api/services/canchapp-api.service';
import { AppPatternModal } from './app-pattern-modal.component';
import { AppPatternModalService } from './services/app-pattern-modal.service';

describe('AppPatternModal & AppPatternModalService', () => {
  let fixture: ComponentFixture<AppPatternModal>;
  let component: AppPatternModal;
  let apiMock: {
    verifyBiometricPatternLogin: ReturnType<typeof vi.fn>;
  };

  beforeEach(() => {
    apiMock = {
      verifyBiometricPatternLogin: vi.fn(),
    };

    TestBed.configureTestingModule({
      imports: [AppPatternModal],
      providers: [{ provide: CanchappApiService, useValue: apiMock }],
    });

    fixture = TestBed.createComponent(AppPatternModal);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('connects dots, builds SVG polyline, emits patternSaved in register mode, and clears', () => {
    const savedSpy = vi.spyOn(component.patternSaved, 'emit');
    fixture.componentRef.setInput('mode', 'register');
    component.visible.set(true);
    fixture.detectChanges();

    // Less than 4 dots triggers warning banner
    const fakeEvt = {
      preventDefault: vi.fn(),
      pointerId: 1,
      currentTarget: null,
    } as unknown as PointerEvent;
    component.onDotPointerDown(1, fakeEvt);
    component.finishPointerDraw();
    component.onDotPointerDown(2, fakeEvt);
    component.finishPointerDraw();
    component.onConfirmRegisterPattern();
    expect(component.banner()?.type).toBe('warning');
    expect(savedSpy).not.toHaveBeenCalled();

    component.onDotPointerDown(5, fakeEvt);
    component.finishPointerDraw();
    component.onDotPointerDown(8, fakeEvt);
    component.finishPointerDraw();
    expect(component.polylinePoints()).toBe('40,40 120,40 120,120 120,200');

    component.onConfirmRegisterPattern();
    expect(savedSpy).toHaveBeenCalledWith({
      pattern: '1-2-5-8',
      dotsCount: 4,
    });
    expect(component.visible()).toBe(false);

    component.visible.set(true);
    fixture.detectChanges();
    component.onDotPointerDown(3, fakeEvt);
    component.clearPattern();
    expect(component.selectedDots()).toEqual([]);
  });

  it('authenticates valid pattern login and handles 401, 404, 429, and email fallback', async () => {
    const authSpy = vi.spyOn(component.authenticated, 'emit');
    const fallbackSpy = vi.spyOn(component.fallbackToEmailCode, 'emit');

    fixture.componentRef.setInput('mode', 'login');
    fixture.componentRef.setInput('initialEmail', 'patron@gmail.com');
    component.visible.set(true);
    fixture.detectChanges();

    expect(component.emailControl.value).toBe('patron@gmail.com');

    const fakeEvt = {
      preventDefault: vi.fn(),
      pointerId: 1,
      currentTarget: null,
    } as unknown as PointerEvent;
    for (const id of [1, 4, 7, 8]) {
      component.onDotPointerDown(id, fakeEvt);
      component.finishPointerDraw();
    }

    apiMock.verifyBiometricPatternLogin.mockReturnValueOnce(
      of({
        user: {
          id: 'u-pat-1',
          full_name: 'Ana',
          email: 'patron@gmail.com',
          password_hash: null,
          role: 'deportista',
          auth_provider: 'email',
          google_sub: null,
          failed_login_attempts: 0,
          locked_until: null,
          created_at: '',
          updated_at: '',
        },
        device: {
          id: 'pat-1',
          deviceName: 'Patrón de puntos 3x3',
          lastVerifiedAt: '2026-12-06T00:00:00Z',
        },
      }),
    );

    await component.onAuthenticateSubmit();
    expect(authSpy).toHaveBeenCalledWith(
      expect.objectContaining({ deviceName: 'Patrón de puntos 3x3' }),
    );
    expect(component.visible()).toBe(false);

    const patService = fixture.debugElement.injector.get(
      AppPatternModalService,
    );

    apiMock.verifyBiometricPatternLogin.mockReturnValueOnce(
      throwError(
        () =>
          new HttpErrorResponse({
            status: 401,
            error: { message: 'Patrón incorrecto. Intentos restantes: 2.' },
          }),
      ),
    );
    const res401 = await patService.verifyPatternLogin(
      'patron@gmail.com',
      [1, 2, 3, 6],
    );
    expect(res401.banner.type).toBe('warning');

    apiMock.verifyBiometricPatternLogin.mockReturnValueOnce(
      throwError(
        () =>
          new HttpErrorResponse({
            status: 404,
            error: { message: 'No tienes patrón.' },
          }),
      ),
    );
    const res404 = await patService.verifyPatternLogin(
      'patron@gmail.com',
      [1, 2, 3, 6],
    );
    expect(res404.banner.type).toBe('warning');

    apiMock.verifyBiometricPatternLogin.mockReturnValueOnce(
      throwError(
        () =>
          new HttpErrorResponse({
            status: 429,
            error: { message: 'Bloqueado 3 intentos' },
          }),
      ),
    );
    const res429 = await patService.verifyPatternLogin(
      'patron@gmail.com',
      [1, 2, 3, 6],
    );
    expect(res429.banner.type).toBe('error');

    component.visible.set(true);
    fixture.detectChanges();
    component.useEmailCodeFallback();
    expect(fallbackSpy).toHaveBeenCalledWith('patron@gmail.com');
  });

  it('clears emailControl when opening login mode without initialEmail', () => {
    fixture.componentRef.setInput('mode', 'login');
    fixture.componentRef.setInput('initialEmail', '');
    component.emailControl.setValue('old@gmail.com');
    component.visible.set(true);
    fixture.detectChanges();

    expect(component.emailControl.value).toBe('');
  });
});
