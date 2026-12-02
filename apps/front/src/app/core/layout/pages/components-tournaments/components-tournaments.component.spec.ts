import '@angular/compiler';
import { beforeEach, describe, expect, it } from 'vitest';
import { INITIAL_TOURNAMENTS } from './consts/components-tournaments.const';
import type { TournamentItem } from './interfaz/components-tournaments.interfaz';
import { ComponentsTournamentsService } from './services/components-tournaments.service';

describe('ComponentsTournamentsService (HU-14)', () => {
  let service: ComponentsTournamentsService;

  beforeEach(() => {
    service = new ComponentsTournamentsService();
  });

  it('debe inicializar los 3 torneos del mockup con sus estados iniciales', () => {
    expect(INITIAL_TOURNAMENTS).toHaveLength(3);
    expect(INITIAL_TOURNAMENTS[0].title).toBe('Copa Nocturna de Pádel');
    expect(INITIAL_TOURNAMENTS[0].enrolled).toBe(true);
    expect(INITIAL_TOURNAMENTS[0].slotsRemaining).toBe(6);
    expect(INITIAL_TOURNAMENTS[1].enrolled).toBe(false);
    expect(INITIAL_TOURNAMENTS[2].enrolled).toBe(false);
  });

  it('debe formatear premios y badges de cupos correctamente (CA-14.2)', () => {
    expect(service.formatPrize(3000000)).toContain('3.000.000');
    expect(service.formatSlotsBadge(6)).toBe('6 cupos');
    expect(service.formatSlotsBadge(1)).toBe('1 cupo');
    expect(service.formatSlotsBadge(0)).toBe('Sin cupos');
  });

  it('debe inscribir al usuario y decrementar los cupos disponibles (CA-14.1)', () => {
    const result = service.enroll(INITIAL_TOURNAMENTS, 'TRN-02');
    const tenis = result.updatedList.find((t) => t.id === 'TRN-02');

    expect(tenis?.enrolled).toBe(true);
    expect(tenis?.slotsRemaining).toBe(11);
    expect(result.banner.title).toBe('Inscripción confirmada');
  });

  it('debe evitar doble inscripción si el usuario ya está inscrito (CA-14.3)', () => {
    const result = service.enroll(INITIAL_TOURNAMENTS, 'TRN-01');
    const padel = result.updatedList.find((t) => t.id === 'TRN-01');

    expect(padel?.slotsRemaining).toBe(6);
    expect(result.banner.title).toBe('Ya estás inscrito');
  });

  it('debe cerrar la inscripción cuando el torneo tiene 0 cupos (CA-14.4)', () => {
    const closedList: TournamentItem[] = [
      { ...INITIAL_TOURNAMENTS[1], slotsRemaining: 0, enrolled: false },
    ];
    expect(service.canEnroll(closedList[0])).toBe(false);
    expect(service.getButtonLabel(closedList[0])).toBe('Cupos agotados');

    const result = service.enroll(closedList, 'TRN-02');
    expect(result.updatedList[0].enrolled).toBe(false);
    expect(result.banner.title).toBe('Inscripciones cerradas');
  });

  it('debe filtrar por disciplina e inscritos', () => {
    expect(service.filterTournaments(INITIAL_TOURNAMENTS, 'all')).toHaveLength(
      3,
    );
    expect(
      service.filterTournaments(INITIAL_TOURNAMENTS, 'padel'),
    ).toHaveLength(1);
    expect(
      service.filterTournaments(INITIAL_TOURNAMENTS, 'enrolled'),
    ).toHaveLength(1);
  });
});
