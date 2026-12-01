import '@angular/compiler';
import { Injector, runInInjectionContext } from '@angular/core';
import { beforeEach, describe, expect, it } from 'vitest';
import { AuthService } from './auth.service';
import { BookingService } from './booking.service';
import { CatalogService } from './catalog.service';
import { CommunityService } from './community.service';
import { NotificationService } from './notification.service';

describe('CanchApp core services', () => {
  let injector: Injector;
  let authService: AuthService;
  let catalogService: CatalogService;
  let notificationService: NotificationService;
  let bookingService: BookingService;
  let communityService: CommunityService;

  beforeEach(() => {
    injector = Injector.create({
      providers: [
        { provide: AuthService, useClass: AuthService },
        { provide: CatalogService, useClass: CatalogService },
        { provide: NotificationService, useClass: NotificationService },
        { provide: BookingService, useClass: BookingService },
        { provide: CommunityService, useClass: CommunityService },
      ],
    });
    authService = injector.get(AuthService);
    catalogService = injector.get(CatalogService);
    notificationService = injector.get(NotificationService);
    bookingService = runInInjectionContext(injector, () =>
      injector.get(BookingService),
    );
    communityService = injector.get(CommunityService);
  });

  it('enforces duplicate email check, lockout after 5 failures, and guest prompt (CA-01.6, CA-02.5, CA-06.2)', () => {
    const dup = authService.register(
      'Otro Usuario',
      'cristian.calderon@ibero.edu.co',
      'CanchApp123',
    );
    expect(dup.ok).toBe(false);

    for (let i = 0; i < 4; i++) {
      const fail = authService.login(
        'cristian.calderon@ibero.edu.co',
        'Wrong1',
      );
      expect(fail.ok).toBe(false);
      expect(fail.locked).toBeUndefined();
    }
    const fifth = authService.login('cristian.calderon@ibero.edu.co', 'Wrong1');
    expect(fifth.locked).toBe(true);

    authService.enterAsGuest();
    expect(authService.requireAuthOrPrompt()).toBe(false);
    expect(authService.guestPromptOpen()).toBe(true);
  });

  it('lists all 10 disciplines and sorts courts by distance when GPS is active (CA-07.2, CA-09.1)', () => {
    expect(catalogService.disciplines().length).toBe(10);
    catalogService.setGpsPermission('precise');
    const ordered = catalogService.orderedCourts();
    expect(ordered[0].distanceKm).toBeLessThanOrEqual(ordered[1].distanceKm);
  });

  it('prevents duplicate court names in same venue and adds valid courts (CA-15.3, CA-15.5)', () => {
    const dup = catalogService.addCourt({
      name: 'Cancha 2 Cubierta',
      disciplineId: 'padel',
      venueName: 'Pádel Club Zona T',
      schedule: '06:00 - 23:00',
      pricePerHour: 95000,
    });
    expect(dup.ok).toBe(false);

    const ok = catalogService.addCourt({
      name: 'Cancha 3 Cristal Panorámica',
      disciplineId: 'padel',
      venueName: 'Pádel Club Zona T',
      schedule: '06:00 - 23:00',
      pricePerHour: 95000,
    });
    expect(ok.ok).toBe(true);
  });

  it('creates bookings, prevents collision, enforces 2h cancel rule, and frees slot on cancel (CA-10, CA-11)', () => {
    const court = catalogService.courts()[0];
    const date = '2099-05-10';
    const created = bookingService.createBooking(court, date, '19:00');
    expect(created.ok).toBe(true);

    const collision = bookingService.createBooking(court, date, '19:00');
    expect(collision.ok).toBe(false);
    expect(collision.message).toBe('Este horario ya fue reservado. Elige otro');

    const nearBooking = bookingService.bookings().find((b) => b.id === 'res-3');
    expect(nearBooking).toBeDefined();
    if (nearBooking) {
      expect(bookingService.canCancel(nearBooking)).toBe(false);
    }

    if (created.booking) {
      expect(bookingService.cancelBooking(created.booking.id)).toBe(true);
      const slotsAfter = bookingService.getSlotsForCourtAndDate(court.id, date);
      expect(slotsAfter.find((s) => s.time === '19:00')?.available).toBe(true);
    }
  });

  it('supports joining open matches, tournament registration, and chronological notifications (CA-12, CA-13, CA-14)', () => {
    const notifs = notificationService.notifications();
    expect(notifs.length).toBeGreaterThanOrEqual(4);
    expect(notifs[0].createdAt).toBeGreaterThanOrEqual(notifs[1].createdAt);

    expect(communityService.joinMatch('match-1')).toBe(true);
    expect(communityService.joinMatch('match-1')).toBe(false);

    expect(communityService.registerTournament('tour-2')).toBe(true);
    expect(communityService.registerTournament('tour-2')).toBe(false);
  });
});
