import { DOCUMENT } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { CanchappApiService } from '../../../../core/api/services/canchapp-api.service';
import {
  APP_PATTERN_MODAL_COLORS,
  APP_PATTERN_MODAL_CONFIG,
  APP_PATTERN_MODAL_NODES,
} from '../consts/app-pattern-modal.const';
import type { PatternOperationResult } from '../interfaz/app-pattern-modal.interfaz';

@Injectable()
export class AppPatternModalService {
  private readonly api = inject(CanchappApiService);
  private readonly doc = inject(DOCUMENT, { optional: true });

  private readonly nodeMap = new Map(
    APP_PATTERN_MODAL_NODES.map((node) => [node.id, node]),
  );

  serializePattern(selectedIds: number[]): string {
    return selectedIds.join('-');
  }

  isValidPattern(selectedIds: number[]): boolean {
    const uniqueCount = new Set(selectedIds).size;
    return (
      selectedIds.length >= APP_PATTERN_MODAL_CONFIG.minDots &&
      selectedIds.length <= APP_PATTERN_MODAL_CONFIG.maxDots &&
      uniqueCount === selectedIds.length
    );
  }

  buildPolylinePoints(selectedIds: number[]): string {
    return selectedIds
      .map((id) => this.nodeMap.get(id))
      .filter((node): node is NonNullable<typeof node> => Boolean(node))
      .map((node) => `${node.x},${node.y}`)
      .join(' ');
  }

  getRememberedEmail(): string {
    try {
      return (
        this.doc?.defaultView?.localStorage?.getItem(
          APP_PATTERN_MODAL_CONFIG.storageEmailKey,
        ) ?? ''
      );
    } catch {
      return '';
    }
  }

  saveRememberedEmail(email: string): void {
    const normalized = email.trim().toLowerCase();
    if (!normalized) {
      return;
    }
    try {
      this.doc?.defaultView?.localStorage?.setItem(
        APP_PATTERN_MODAL_CONFIG.storageEmailKey,
        normalized,
      );
    } catch {
      // Storage unavailable
    }
  }

  async verifyPatternLogin(
    rawEmail: string,
    selectedIds: number[],
  ): Promise<PatternOperationResult> {
    if (!this.isValidPattern(selectedIds)) {
      return {
        ok: false,
        banner: {
          type: 'warning',
          title: 'Patrón incompleto',
          detail: `Conecta al menos ${APP_PATTERN_MODAL_CONFIG.minDots} puntos distintos antes de verificar.`,
          accentColor: APP_PATTERN_MODAL_COLORS.warning,
          icon: 'pi pi-exclamation-triangle',
        },
      };
    }

    const email = rawEmail.trim().toLowerCase();
    const pattern = this.serializePattern(selectedIds);

    try {
      const verified = await firstValueFrom(
        this.api.verifyBiometricPatternLogin({ email, pattern }),
      );
      this.saveRememberedEmail(email);

      return {
        ok: true,
        authPayload: {
          user: verified.user,
          deviceName: verified.device.deviceName,
        },
        banner: {
          type: 'success',
          title: 'Patrón biométrico verificado',
          detail: `Acceso confirmado (${verified.device.deviceName}).`,
          accentColor: APP_PATTERN_MODAL_COLORS.success,
          icon: 'pi pi-check-circle',
        },
      };
    } catch (error) {
      return this.handleVerifyError(error);
    }
  }

  private handleVerifyError(error: unknown): PatternOperationResult {
    if (error instanceof HttpErrorResponse) {
      const message =
        typeof error.error?.message === 'string' && error.error.message.trim()
          ? error.error.message
          : 'No se pudo validar el patrón biométrico.';

      if (error.status === 404) {
        return {
          ok: false,
          banner: {
            type: 'warning',
            title: 'Patrón no configurado',
            detail: message,
            accentColor: APP_PATTERN_MODAL_COLORS.warning,
            icon: 'pi pi-exclamation-triangle',
          },
        };
      }

      if (error.status === 429) {
        return this.errorResult(
          'Acceso biométrico bloqueado (3 intentos)',
          message,
        );
      }

      if (error.status === 401) {
        return {
          ok: false,
          banner: {
            type: 'warning',
            title: 'Patrón incorrecto',
            detail: message,
            accentColor: APP_PATTERN_MODAL_COLORS.warning,
            icon: 'pi pi-exclamation-triangle',
          },
        };
      }

      return this.errorResult('Error al validar el patrón', message);
    }

    return this.errorResult(
      'Error de conexión',
      'No fue posible comunicarse con el servidor para validar el patrón.',
    );
  }

  private errorResult(title: string, detail: string): PatternOperationResult {
    return {
      ok: false,
      banner: {
        type: 'error',
        title,
        detail,
        accentColor: APP_PATTERN_MODAL_COLORS.error,
        icon: 'pi pi-times-circle',
      },
    };
  }
}
