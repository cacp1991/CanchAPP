import { Component, computed, inject, input, model } from '@angular/core';
import { SelectButtonModule } from 'primeng/selectbutton';
import type {
  AppSlotGridItem,
  AppSlotGridVariant,
} from './interfaz/app-slot-grid.interfaz';
import {
  APP_SLOT_GRID_DEFAULTS,
  APP_SLOT_GRID_DEFAULT_SLOTS,
} from './consts/app-slot-grid.const';
import { AppSlotGridService } from './services/app-slot-grid.service';

/**
 * Wrapper de p-selectbutton para pestañas y franjas horarias disponibles/ocupadas.
 *
 * @example
 * <app-slot-grid [items]="slots" [columns]="3" activeBgColor="#A3E635" [(selectionChange)]="selectedSlot" />
 */
@Component({
  selector: 'app-slot-grid',
  standalone: true,
  imports: [SelectButtonModule],
  templateUrl: './app-slot-grid.component.html',
  styleUrl: './app-slot-grid.component.css',
  providers: [AppSlotGridService],
})
export class AppSlotGrid {
  private readonly gridService = inject(AppSlotGridService);

  readonly items = input<AppSlotGridItem[]>([]);
  readonly columns = input<number>(3);
  readonly activeBgColor = input<string>(APP_SLOT_GRID_DEFAULTS.activeBgColor);
  readonly activeTextColor = input<string>(
    APP_SLOT_GRID_DEFAULTS.activeTextColor,
  );
  readonly multiple = input<boolean>(APP_SLOT_GRID_DEFAULTS.multiple);
  readonly variant = input<AppSlotGridVariant>(APP_SLOT_GRID_DEFAULTS.variant);
  readonly loading = input<boolean>(APP_SLOT_GRID_DEFAULTS.loading);
  readonly skeletonCount = input<number>(APP_SLOT_GRID_DEFAULTS.skeletonCount);

  readonly selectionChange = model<unknown | Array<unknown>>(undefined);

  readonly skeletonItems = computed(() =>
    Array.from({ length: Math.max(1, this.skeletonCount()) }, (_, idx) => idx),
  );

  readonly rows = computed(() =>
    this.gridService.calculateRows(this.items().length, this.columns()),
  );

  readonly isMultiple = computed(() => this.multiple());

  onItemSelect(itemValue: unknown): void {
    if (this.isMultiple()) {
      const current = (this.selectionChange() as Array<unknown>) ?? [];
      const updated = current.includes(itemValue)
        ? current.filter((v) => v !== itemValue)
        : [...current, itemValue];
      this.selectionChange.set(updated);
    } else {
      this.selectionChange.set(itemValue);
    }
  }

  isItemSelected(itemValue: unknown): boolean {
    return this.gridService.isSelected(itemValue, this.selectionChange());
  }

  resolveItemBgColor(item: { disabled?: boolean }, itemValue: unknown): string {
    return this.gridService.resolveItemBgColor(
      item,
      this.isItemSelected(itemValue),
      { activeBgColor: this.activeBgColor() },
    );
  }

  protected readonly defaultSlots = APP_SLOT_GRID_DEFAULT_SLOTS;
}
