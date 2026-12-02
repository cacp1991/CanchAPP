import '@angular/compiler';
import { beforeEach, describe, expect, it } from 'vitest';
import { INITIAL_OPEN_MATCHES } from './consts/components-open-match.const';
import { ComponentsOpenMatchService } from './services/components-open-match.service';

describe('ComponentsOpenMatchService (HU-13)', () => {
  let service: ComponentsOpenMatchService;

  beforeEach(() => {
    service = new ComponentsOpenMatchService();
  });

  it('debe inicializar los 4 partidos del mockup con sus estados', () => {
    expect(INITIAL_OPEN_MATCHES).toHaveLength(4);
    expect(INITIAL_OPEN_MATCHES[0].disciplineLabel).toBe('Pádel');
    expect(INITIAL_OPEN_MATCHES[0].slotsRemaining).toBe(1);
    expect(INITIAL_OPEN_MATCHES[3].disciplineLabel).toBe('Voleibol');
    expect(INITIAL_OPEN_MATCHES[3].slotsRemaining).toBe(0);
  });

  it('debe formatear horario/nivel, título con ícono y subtítulo de cupos', () => {
    const padel = INITIAL_OPEN_MATCHES[0];
    const voleibol = INITIAL_OPEN_MATCHES[3];

    expect(service.formatEyebrow(padel)).toBe('Hoy 19:00 · Intermedio');
    expect(service.formatTitle(padel)).toBe('🏓 Pádel');
    expect(service.formatSubtitle(padel)).toBe('Pádel Club Zona T · faltan 1');
    expect(service.formatSubtitle(voleibol)).toBe(
      'Coliseo Salitre · 0 cupos disponibles',
    );
  });

  it('debe permitir unirse a un partido disponible y decrementar los cupos', () => {
    const result = service.joinMatch(INITIAL_OPEN_MATCHES, 'MCH-02');
    const futbol = result.updatedList.find((m) => m.id === 'MCH-02');

    expect(futbol).toBeDefined();
    expect(futbol?.joined).toBe(true);
    expect(futbol?.slotsRemaining).toBe(2);
    if (futbol) {
      expect(service.getButtonLabel(futbol)).toBe('Unido ✓');
    }
    expect(result.banner.title).toBe('¡Te uniste al partido!');
  });

  it('debe evitar doble unión cuando el usuario ya está unido (CA-13.3)', () => {
    const first = service.joinMatch(INITIAL_OPEN_MATCHES, 'MCH-01');
    const second = service.joinMatch(first.updatedList, 'MCH-01');
    const padel = second.updatedList.find((m) => m.id === 'MCH-01');

    expect(padel?.slotsRemaining).toBe(0);
    expect(second.banner.title).toBe('Ya te uniste a este partido');
  });

  it('debe mostrar Completo y bloquear unión cuando hay 0 cupos (CA-13.4)', () => {
    const voleibol = INITIAL_OPEN_MATCHES[3];
    expect(service.canJoin(voleibol)).toBe(false);
    expect(service.getButtonLabel(voleibol)).toBe('Completo');

    const result = service.joinMatch(INITIAL_OPEN_MATCHES, 'MCH-04');
    expect(result.updatedList[3].joined).toBe(false);
    expect(result.banner.title).toBe('Partido completo');
  });

  it('debe filtrar partidos por disciplina y por partidos unidos', () => {
    expect(service.filterMatches(INITIAL_OPEN_MATCHES, 'all')).toHaveLength(4);
    expect(service.filterMatches(INITIAL_OPEN_MATCHES, 'tenis')).toHaveLength(
      1,
    );

    const joined = service.joinMatch(INITIAL_OPEN_MATCHES, 'MCH-03');
    expect(service.filterMatches(joined.updatedList, 'joined')).toHaveLength(1);
  });
});
