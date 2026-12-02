import '@angular/compiler';
import { describe, it, expect, beforeEach } from 'vitest';
import { FormControl } from '@angular/forms';
import {
  PANEL_ADMIN_DISCIPLINES,
  PANEL_ADMIN_LIMITS,
  PANEL_ADMIN_TEXTS,
} from './consts/panel-admin.const';
import { PanelAdminService } from './services/panel-admin.service';

describe('PanelAdminService & Admin rules (HU-15, HU-16)', () => {
  let service: PanelAdminService;

  beforeEach(() => {
    service = new PanelAdminService();
  });

  it('should expose all 10 sports disciplines (HU-07)', () => {
    expect(PANEL_ADMIN_DISCIPLINES).toHaveLength(10);
  });

  it('should register a valid court and emit CA-15.5 success banner', () => {
    const result = service.registerCourt({
      name: 'Cancha 3 Cristal Panorámica',
      discipline: 'Pádel',
      venue: 'Pádel Club Zona T',
      schedule: '06:00 - 23:00',
      hourlyRate: 95000,
    });

    expect(result.ok).toBe(true);
    expect(result.banner.title).toBe(PANEL_ADMIN_TEXTS.courtSuccess);
    expect(service.courts()).toHaveLength(1);
  });

  it('should reject duplicate court name in the same venue (CA-15.3)', () => {
    service.registerCourt({
      name: 'Cancha 3 Cristal Panorámica',
      discipline: 'Pádel',
      venue: 'Pádel Club Zona T',
      schedule: '06:00 - 23:00',
      hourlyRate: 95000,
    });

    const duplicate = service.registerCourt({
      name: 'cancha 3 cristal panorámica',
      discipline: 'Pádel',
      venue: 'pádel club zona t',
      schedule: '07:00 - 22:00',
      hourlyRate: 85000,
    });

    expect(duplicate.ok).toBe(false);
    expect(duplicate.banner.title).toBe(PANEL_ADMIN_TEXTS.courtDuplicateError);
    expect(service.courts()).toHaveLength(1);
  });

  it('should validate positive hourly rate > 0 (CA-15.2)', () => {
    const validator = PanelAdminService.positiveNumberValidator();
    expect(validator(new FormControl('0'))).toEqual({ positiveNumber: true });
    expect(validator(new FormControl('-5000'))).toEqual({
      positiveNumber: true,
    });
    expect(validator(new FormControl('95000'))).toBeNull();
  });

  it('should validate future date strictly after today (CA-16.2)', () => {
    const ref = new Date(2026, 11, 1);
    const validator = PanelAdminService.futureDateValidator(ref);

    expect(validator(new FormControl(new Date(2026, 11, 1)))).toEqual({
      futureDate: true,
    });
    expect(validator(new FormControl(new Date(2026, 10, 30)))).toEqual({
      futureDate: true,
    });
    expect(validator(new FormControl(new Date(2026, 11, 12)))).toBeNull();
  });

  it('should validate integer tournament slots between 2 and 64 (CA-16.2)', () => {
    const validator = PanelAdminService.integerRangeValidator(
      PANEL_ADMIN_LIMITS.minSlots,
      PANEL_ADMIN_LIMITS.maxSlots,
    );

    expect(validator(new FormControl('1'))).toEqual({ integerRange: true });
    expect(validator(new FormControl('65'))).toEqual({ integerRange: true });
    expect(validator(new FormControl('16.5'))).toEqual({ integerRange: true });
    expect(validator(new FormControl('16'))).toBeNull();
  });

  it('should publish a valid tournament and update catalog summary (CA-16.3)', () => {
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 10);

    const result = service.publishTournament({
      name: 'Copa Fin de Año CanchApp',
      discipline: 'Fútbol',
      eventDate: tomorrow,
      prize: '$4.000.000',
      slots: 16,
    });

    expect(result.ok).toBe(true);
    expect(result.banner.title).toBe(PANEL_ADMIN_TEXTS.tournamentSuccess);
    expect(service.tournaments()).toHaveLength(1);
    expect(service.getCatalogSummary()).toContain('Copa Fin de Año CanchApp');
  });
});
