import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { StartupService } from './core/config/services/startup.service';
import { App } from './app';

describe('App', () => {
  let fixture: ComponentFixture<App>;

  beforeEach(async () => {
    vi.useFakeTimers();
    await TestBed.configureTestingModule({
      imports: [App],
      providers: [
        provideRouter([]),
        {
          provide: StartupService,
          useValue: { whenReady: vi.fn().mockResolvedValue(true) },
        },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(App);
    fixture.detectChanges();
  });

  afterEach(() => {
    fixture.destroy();
    vi.useRealTimers();
  });

  it('shows the loading screen and removes it when startup finishes', async () => {
    expect(
      fixture.nativeElement.querySelector('app-loading-screen'),
    ).toBeTruthy();

    await Promise.resolve();
    fixture.detectChanges();
    vi.advanceTimersByTime(6500);
    fixture.detectChanges();

    expect(
      fixture.nativeElement.querySelector('app-loading-screen'),
    ).toBeNull();
  });
});
