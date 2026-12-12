import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { AppLoadingScreen } from './app-loading-screen.component';
import { AppLoadingScreenService } from './services/app-loading-screen.service';

describe('AppLoadingScreen', () => {
  let fixture: ComponentFixture<AppLoadingScreen>;
  let component: AppLoadingScreen;

  beforeEach(() => {
    vi.useFakeTimers();
    fixture = TestBed.createComponent(AppLoadingScreen);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  afterEach(() => {
    fixture.destroy();
    vi.useRealTimers();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should render the brand, message and progress bar', () => {
    fixture.componentRef.setInput('message', 'Encendiendo la API');
    fixture.detectChanges();

    const brand: HTMLElement =
      fixture.nativeElement.querySelector('.brand-name');
    const message: HTMLElement =
      fixture.nativeElement.querySelector('.status-message');
    const progress: HTMLElement = fixture.nativeElement.querySelector(
      '[role="progressbar"]',
    );

    expect(brand.textContent).toContain('Canch');
    expect(brand.textContent).toContain('App');
    expect(message.textContent).toContain('Encendiendo la API');
    expect(progress.getAttribute('aria-valuenow')).toBeTruthy();
  });

  it('should complete the bar and emit dismissed when the backend is ready', () => {
    const dismissedSpy = vi.spyOn(component.dismissed, 'emit');
    fixture.componentRef.setInput('minDurationMs', 0);
    fixture.componentRef.setInput('backendReady', true);
    fixture.componentRef.setInput('startupFinished', true);
    fixture.detectChanges();

    vi.advanceTimersByTime(160);
    expect(component.progress()).toBe(100);

    vi.advanceTimersByTime(1000);
    expect(dismissedSpy).toHaveBeenCalledTimes(1);
  });
});

describe('AppLoadingScreenService', () => {
  const service = new AppLoadingScreenService();

  it('should grow quickly at first and then creep slowly near the cap', () => {
    const start = service.computeFakeProgress(0, 10000);
    const middle = service.computeFakeProgress(5000, 10000);
    const plateau = service.computeFakeProgress(10000, 10000);
    const late = service.computeFakeProgress(60000, 10000);

    expect(start).toBe(4);
    expect(middle).toBeGreaterThan(start);
    expect(plateau).toBeGreaterThan(middle);
    expect(plateau).toBeLessThanOrEqual(96);
    expect(late).toBeGreaterThan(plateau);
    expect(late).toBeLessThanOrEqual(99);
  });

  it('should resolve the ready, slow and offline messages', () => {
    expect(
      service.resolveMessage({
        progress: 20,
        ready: true,
        finished: true,
        message: 'Base',
      }),
    ).toContain('Servidor listo');
    expect(
      service.resolveMessage({
        progress: 90,
        ready: false,
        finished: false,
        message: 'Base',
      }),
    ).toContain('despertando');
    expect(
      service.resolveMessage({
        progress: 100,
        ready: false,
        finished: true,
        message: 'Base',
      }),
    ).toContain('de todas formas');
    expect(
      service.resolveMessage({
        progress: 20,
        ready: false,
        finished: false,
        message: 'Base',
      }),
    ).toBe('Base');
  });
});
