import { provideHttpClient, withFetch } from '@angular/common/http';
import {
  ApplicationConfig,
  inject,
  Injector,
  NgZone,
  provideAppInitializer,
  provideBrowserGlobalErrorListeners,
} from '@angular/core';
import { provideRouter, Router } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { CanchappApiService } from './core/api/services/canchapp-api.service';
import { SessionNavigationLockService } from './core/auth/session-navigation-lock.service';
import { SessionService } from './core/auth/session.service';
import { providePrimeNG } from 'primeng/config';
import { definePreset } from '@primeuix/themes';
import type { Preset } from '@primeuix/themes/types';
import type { AuraBaseDesignTokens } from '@primeuix/themes/aura/base';
import AuraBase from '@primeuix/themes/aura/base';
import badge from '@primeuix/themes/aura/badge';
import button from '@primeuix/themes/aura/button';
import card from '@primeuix/themes/aura/card';
import datepicker from '@primeuix/themes/aura/datepicker';
import dialog from '@primeuix/themes/aura/dialog';
import inputtext from '@primeuix/themes/aura/inputtext';
import menubar from '@primeuix/themes/aura/menubar';
import message from '@primeuix/themes/aura/message';
import password from '@primeuix/themes/aura/password';
import ripple from '@primeuix/themes/aura/ripple';
import select from '@primeuix/themes/aura/select';
import selectbutton from '@primeuix/themes/aura/selectbutton';
import tag from '@primeuix/themes/aura/tag';
import { API_BASE_URL } from './core/api/consts/api.const';
import { RuntimeConfigService } from './core/config/services/runtime-config.service';
import { StartupService } from './core/config/services/startup.service';
import { appRoutes } from './app.routes';

const AuraCore: Preset<AuraBaseDesignTokens> = {
  ...AuraBase,
  components: {
    badge,
    button,
    card,
    datepicker,
    dialog,
    inputtext,
    menubar,
    message,
    password,
    ripple,
    select,
    selectbutton,
    tag,
  },
};

const CanchAppPreset = definePreset(AuraCore, {
  semantic: {
    primary: {
      50: '{lime.50}',
      100: '{lime.100}',
      200: '{lime.200}',
      300: '{lime.300}',
      400: '#A3E635',
      500: '#A3E635',
      600: '#84CC16',
      700: '#65A30D',
      800: '#4D7C0F',
      900: '#3F6212',
      950: '#1A2E05',
    },
    colorScheme: {
      dark: {
        primary: {
          color: '#A3E635',
          contrastColor: '#0B0F17',
          hoverColor: '#bef264',
          activeColor: '#84CC16',
        },
        surface: {
          0: '#F8FAFC',
          50: '#F8FAFC',
          100: '#E2E8F0',
          200: '#CBD5E1',
          300: '#94A3B8',
          400: '#64748B',
          500: '#475569',
          600: '#334155',
          700: '#2A354D',
          800: '#151C2C',
          900: '#0B0F17',
          950: '#0B0F17',
        },
        formField: {
          background: '#151C2C',
          disabledBackground: '#1E293B',
          filledBackground: '#151C2C',
          filledHoverBackground: '#1E293B',
          filledFocusBackground: '#151C2C',
          borderColor: '#2A354D',
          hoverBorderColor: '#3B82F6',
          focusBorderColor: '#A3E635',
          invalidBorderColor: '#EF4444',
          color: '#F8FAFC',
          disabledColor: '#64748B',
          placeholderColor: '#94A3B8',
          invalidPlaceholderColor: '#FCA5A5',
          floatLabelColor: '#94A3B8',
          floatLabelFocusColor: '#A3E635',
          floatLabelActiveColor: '#94A3B8',
          floatLabelInvalidColor: '#EF4444',
          iconColor: '#94A3B8',
        },
        overlay: {
          select: {
            background: '#151C2C',
            borderColor: '#2A354D',
            color: '#F8FAFC',
          },
          popover: {
            background: '#151C2C',
            borderColor: '#2A354D',
            color: '#F8FAFC',
          },
          modal: {
            background: '#151C2C',
            borderColor: '#2A354D',
            color: '#F8FAFC',
          },
        },
      },
    },
  },
});

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    {
      provide: API_BASE_URL,
      useFactory: () => inject(RuntimeConfigService).apiBaseUrl,
    },
    provideRouter(appRoutes),
    provideHttpClient(withFetch()),
    provideAppInitializer(async () => {
      const runtimeConfig = inject(RuntimeConfigService);
      const startup = inject(StartupService);
      const injector = inject(Injector);
      const sessionService = inject(SessionService);
      const sessionNavigationLock = inject(SessionNavigationLockService);
      const router = inject(Router);
      const ngZone = inject(NgZone);

      await runtimeConfig.load();

      sessionNavigationLock.init();

      sessionService.setOnSessionExpired(() => {
        ngZone.run(() => {
          void router.navigate(['/auth'], {
            queryParams: { reason: 'inactivity' },
            replaceUrl: true,
          });
        });
      });

      if (typeof window !== 'undefined' && typeof document !== 'undefined') {
        let lastEventTs = 0;
        const onUserActivity = () => {
          const now = Date.now();
          if (now - lastEventTs < 5000) return;
          lastEventTs = now;
          sessionService.recordActivity(now);
        };
        const events: Array<keyof WindowEventMap> = [
          'mousemove',
          'mousedown',
          'keydown',
          'scroll',
          'touchstart',
          'click',
          'pointerdown',
        ];
        ngZone.runOutsideAngular(() => {
          for (const eventName of events) {
            window.addEventListener(eventName, onUserActivity, {
              passive: true,
            });
          }
          document.addEventListener('visibilitychange', () => {
            if (!document.hidden) {
              sessionService.checkInactivity();
            }
          });
        });
      }

      sessionService.checkInactivity();

      void startup.whenReady().then(async (ready) => {
        if (!ready) {
          return;
        }
        try {
          const api = injector.get(CanchappApiService);
          const cfg = await firstValueFrom(api.getMapConfig());
          if (cfg.mapbox_access_token) {
            (
              globalThis as { __CANCHAPP_MAPBOX_TOKEN__?: string }
            ).__CANCHAPP_MAPBOX_TOKEN__ = cfg.mapbox_access_token;
          }
        } catch {
          // Mantiene el modo fallback local si el backend aún no está disponible
        }
      });
    }),
    providePrimeNG({
      theme: {
        preset: CanchAppPreset,
        options: {
          darkModeSelector: '.dark-theme',
        },
      },
    }),
  ],
};
