import '@angular/compiler';
import { beforeEach, describe, expect, it } from 'vitest';
import {
  EXPLORER_DISCIPLINES,
  INITIAL_EXPLORER_CLUBS,
} from './consts/components-explorer.const';
import { ComponentsExplorerService } from './services/components-explorer.service';

describe('ComponentsExplorerService (HU-07)', () => {
  let service: ComponentsExplorerService;

  beforeEach(() => {
    service = new ComponentsExplorerService();
  });

  it('debe inicializar los 4 clubes y las 10 disciplinas del mockup', () => {
    expect(INITIAL_EXPLORER_CLUBS).toHaveLength(4);
    expect(EXPLORER_DISCIPLINES).toHaveLength(10);
    expect(INITIAL_EXPLORER_CLUBS[0].name).toBe('Pádel Club Zona T');
    expect(EXPLORER_DISCIPLINES[0].label).toBe('Tenis');
    expect(EXPLORER_DISCIPLINES[9].label).toBe('Ping pong');
  });

  it('debe ordenar clubes de menor a mayor distancia en ambos modos GPS', () => {
    const gpsSorted = service.filterAndSortClubs(
      INITIAL_EXPLORER_CLUBS,
      '',
      null,
      'gps',
    );
    expect(gpsSorted.map((c) => c.name)).toEqual([
      'Pádel Club Zona T',
      'Swing Lab Golf',
      'Golazo F5 Chicó',
      'Arena Usaquén',
    ]);

    const northSorted = service.filterAndSortClubs(
      INITIAL_EXPLORER_CLUBS,
      '',
      null,
      'north',
    );
    expect(northSorted[0].name).toBe('Arena Usaquén');
    expect(northSorted[0].altDistanceKm).toBe(0.9);
  });

  it('debe filtrar clubes por búsqueda de barrio o nombre y por disciplina', () => {
    const byQuery = service.filterAndSortClubs(
      INITIAL_EXPLORER_CLUBS,
      'parque 93',
      null,
      'gps',
    );
    expect(byQuery).toHaveLength(1);
    expect(byQuery[0].name).toBe('Swing Lab Golf');

    const byDiscipline = service.filterAndSortClubs(
      INITIAL_EXPLORER_CLUBS,
      '',
      'futbol',
      'gps',
    );
    expect(byDiscipline).toHaveLength(1);
    expect(byDiscipline[0].name).toBe('Golazo F5 Chicó');

    const empty = service.filterAndSortClubs(
      INITIAL_EXPLORER_CLUBS,
      '',
      'yoga',
      'gps',
    );
    expect(empty).toHaveLength(0);
  });

  it('debe formatear distancia y tarifa COP por hora', () => {
    expect(service.formatDistance(1.2)).toBe('1.2 km');
    expect(service.formatPricePerHour(90000)).toContain('90.000/h');
  });
});
