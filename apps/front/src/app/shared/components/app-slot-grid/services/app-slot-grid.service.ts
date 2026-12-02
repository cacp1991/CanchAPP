import { Injectable } from '@angular/core';
import type { AppSlotGridInputs } from '../interfaz/app-slot-grid.interfaz';
import { APP_SLOT_GRID_DEFAULTS } from '../consts/app-slot-grid.const';

/**
 * Servicio de lógica reutilizable para <app-slot-grid>.
 * Encapsula el cálculo de columnas, estado de selección y validación de franjas.
 */
@Injectable()
export class AppSlotGridService {
  /** Calcula el número de filas necesarias dado el total de ítems y columnas */
  calculateRows(itemsCount: number, columns: number): number {
    return Math.ceil(itemsCount / columns);
  }

  /** Indica si un ítem está seleccionado */
  isSelected(itemValue: unknown, selection: unknown | Array<unknown>): boolean {
    if (Array.isArray(selection)) {
      return selection.includes(itemValue);
    }
    return selection === itemValue;
  }

  /** Resuelve el color de fondo de un ítem según su estado */
  resolveItemBgColor(
    item: { disabled?: boolean },
    selected: boolean,
    inputs: Partial<AppSlotGridInputs>,
  ): string {
    if (item.disabled) return '#2A354D';
    if (selected)
      return inputs['activeBgColor'] ?? APP_SLOT_GRID_DEFAULTS['activeBgColor'];
    return '';
  }
}
