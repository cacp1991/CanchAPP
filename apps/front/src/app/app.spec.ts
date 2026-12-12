import { signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { App } from './app';
import {
  GpsPermissionService,
  type GpsPermissionStatus,
} from './core/auth/gps-permission.service';
import { SessionService } from './core/auth/session.service';
import { StartupService } from './core/config/services/startup.service';

describe('App', () => {
  let fixture: ComponentFixture<App>;

  beforeEach(() => {
    vi.useFakeTimers();
    if (typeof sessionStorage !== 'undefined') {
      sessionStorage.clear();
    }
  });

  afterEach(() => {
    fixture?.destroy();
    vi.useRealTimers();
    if (typeof sessionStorage !== 'undefined') {
      sessionStorage.clear();
    }
  });

  it('does not show the loading screen when the initial ping responds quickly', async () => {
    await TestBed.configureTestingModule({
      imports: [App],
      providers: [
        provideRouter([]),
        {
          provide: StartupService,
          useValue: {
            whenReady: vi.fn().mockResolvedValue(true),
            isSlowStart: signal(false),
          },
        },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(App);
    fixture.detectChanges();

    await Promise.resolve();
    fixture.detectChanges();
    vi.advanceTimersByTime(1000);
    fixture.detectChanges();

    expect(
      fixture.nativeElement.querySelector('app-loading-screen'),
    ).toBeNull();
  });

  it('shows the loading screen on slow startup and removes it when backend finishes', async () => {
    let resolveReady!: (ready: boolean) => void;
    const readyPromise = new Promise<boolean>((resolve) => {
      resolveReady = resolve;
    });

    await TestBed.configureTestingModule({
      imports: [App],
      providers: [
        provideRouter([]),
        {
          provide: StartupService,
          useValue: {
            whenReady: vi.fn().mockReturnValue(readyPromise),
            isSlowStart: signal(false),
          },
        },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(App);
    fixture.detectChanges();

    expect(
      fixture.nativeElement.querySelector('app-loading-screen'),
    ).toBeNull();

    vi.advanceTimersByTime(700);
    fixture.detectChanges();
    expect(
      fixture.nativeElement.querySelector('app-loading-screen'),
    ).toBeTruthy();

    resolveReady(true);
    await Promise.resolve();
    fixture.detectChanges();
    vi.advanceTimersByTime(2500);
    fixture.detectChanges();

    expect(
      fixture.nativeElement.querySelector('app-loading-screen'),
    ).toBeNull();
  });

  it('blocks authenticated users with GPS modal until permission is granted', async () => {
    const statusSig = signal<GpsPermissionStatus>('prompt');
    const gpsMock = {
      status: statusSig,
      errorMessage: signal<string | null>(null),
      isGranted: () => statusSig() === 'granted',
      checkInitialPermission: vi.fn().mockResolvedValue('prompt'),
      requestPermission: vi.fn(async () => {
        statusSig.set('granted');
        return 'granted' as GpsPermissionStatus;
      }),
      reset: vi.fn(),
    };

    await TestBed.configureTestingModule({
      imports: [App],
      providers: [
        provideRouter([]),
        {
          provide: StartupService,
          useValue: {
            whenReady: vi.fn().mockResolvedValue(true),
            isSlowStart: signal(false),
          },
        },
        {
          provide: GpsPermissionService,
          useValue: gpsMock,
        },
      ],
    }).compileComponents();

    const session = TestBed.inject(SessionService);
    fixture = TestBed.createComponent(App);
    fixture.detectChanges();
    await Promise.resolve();

    // Unauthenticated: no GPS modal
    expect(
      fixture.nativeElement.querySelector('app-gps-permission-modal'),
    ).toBeNull();

    // Login: GPS modal blocks the app
    session.login({
      id: 'u-1',
      fullName: 'Ana',
      email: 'ana@canchapp.co',
      role: 'deportista',
    });
    fixture.detectChanges();
    await Promise.resolve();
    fixture.detectChanges();

    expect(gpsMock.checkInitialPermission).toHaveBeenCalled();
    expect(
      fixture.nativeElement.querySelector('app-gps-permission-modal'),
    ).toBeTruthy();

    // Grant GPS: modal disappears
    statusSig.set('granted');
    fixture.detectChanges();
    expect(
      fixture.nativeElement.querySelector('app-gps-permission-modal'),
    ).toBeNull();
  });
});
