import { ComponentFixture, TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { MAPBOX_ACCESS_TOKEN } from '../../../core/api/consts/api.const';
import { AppVenueCourtModal } from './app-venue-court-modal.component';
import { AppVenueCourtModalService } from './services/app-venue-court-modal.service';

describe('AppVenueCourtModal & AppVenueCourtModalService', () => {
  let service: AppVenueCourtModalService;
  let fixture: ComponentFixture<AppVenueCourtModal>;
  let modal: AppVenueCourtModal;

  const disciplines = [
    { id: 'd-padel', name: 'Pádel' },
    { id: 'd-futbol', name: 'Fútbol' },
  ];

  beforeEach(() => {
    service = new AppVenueCourtModalService();
    TestBed.configureTestingModule({
      imports: [AppVenueCourtModal],
      providers: [{ provide: MAPBOX_ACCESS_TOKEN, useValue: '' }],
    });
    fixture = TestBed.createComponent(AppVenueCourtModal);
    modal = fixture.componentInstance;
    fixture.componentRef.setInput('disciplines', disciplines);
    fixture.detectChanges();
  });

  it('generates distinct fake territorial data each time a different map point is picked', () => {
    const first = service.generateMockDataForPoint(
      { lat: 6.438, lng: -75.331 },
      disciplines,
      1,
    );
    const second = service.generateMockDataForPoint(
      { lat: 4.854, lng: -74.063 },
      disciplines,
      2,
    );
    const third = service.generateMockDataForPoint(
      { lat: 5.535, lng: -73.368 },
      disciplines,
      3,
    );

    expect(first.latitude).toBe(6.438);
    expect(first.longitude).toBe(-75.331);
    expect(first.city).toBe('Barbosa');
    expect(second.city).toBe('Chía');
    expect(third.city).toBe('Tunja');
    expect(first.venueName).not.toBe(second.venueName);
    expect(first.isMockData).toBe(true);
  });

  it('enriches draft with Mapbox reverse geocode when a valid token is provided', async () => {
    const base = service.generateMockDataForPoint(
      { lat: 6.438, lng: -75.331 },
      disciplines,
      1,
    );
    const fakeFetch = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        features: [
          {
            text: 'Vereda El Hatillo',
            place_name: 'Vereda El Hatillo, Barbosa, Antioquia, Colombia',
            context: [
              { id: 'locality.1', text: 'Vereda El Hatillo' },
              { id: 'place.1', text: 'Barbosa' },
              { id: 'region.1', text: 'Antioquia' },
            ],
          },
        ],
      }),
    });

    const res = await service.enrichWithMapboxGeocode(
      base,
      'pk.eyJ1IjoiY2FuY2hhcHAifQ.test',
      fakeFetch as never,
    );
    expect(res.geocoded).toBe(true);
    expect(res.draft.city).toBe('Barbosa');
    expect(res.draft.department).toBe('Antioquia');
    expect(res.draft.neighborhood).toBe('Vereda El Hatillo');

    const skipped = await service.enrichWithMapboxGeocode(base, '');
    expect(skipped.geocoded).toBe(false);
  });

  it('populates form, validates schedule, and emits payload on submit', async () => {
    const emitted: unknown[] = [];
    modal.saved.subscribe((payload) => emitted.push(payload));

    fixture.componentRef.setInput('point', { lat: 6.438, lng: -75.331 });
    modal.visible.set(true);
    fixture.detectChanges();
    await fixture.whenStable();

    expect(modal.form.controls.venueName.value).toContain('#');
    expect(modal.form.controls.city.value).toBe('Barbosa');

    // Invalid schedule guard
    modal.form.controls.openTime.setValue('22:00');
    modal.form.controls.closeTime.setValue('07:00');
    modal.submit();
    expect(emitted).toHaveLength(0);

    // Fix schedule and submit
    modal.form.controls.openTime.setValue('07:00');
    modal.form.controls.closeTime.setValue('22:00');
    modal.form.controls.disciplineId.setValue('d-padel');
    modal.submit();
    expect(emitted).toHaveLength(1);

    modal.regenerateMock();
    modal.close();
    expect(modal.visible()).toBe(false);
  });
});
