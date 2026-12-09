import { Component, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { AppButton } from '../../../../shared/components/app-button/app-button.component';
import { AppFormField } from '../../../../shared/components/app-form-field/app-form-field.component';
import { AppStatusBanner } from '../../../../shared/components/app-status-banner/app-status-banner.component';
import { AppMediaCard } from '../../../../shared/components/app-media-card/app-media-card.component';
import { AppSlotGrid } from '../../../../shared/components/app-slot-grid/app-slot-grid.component';
import { AppConfirmModal } from '../../../../shared/components/app-confirm-modal/app-confirm-modal.component';
import { AppBottomNav } from '../../../../shared/components/app-bottom-nav/app-bottom-nav.component';
import { FormControl, ReactiveFormsModule } from '@angular/forms';

/**
 * Página de preview que integra los 7 componentes reutilizables de CanchApp.
 * Sirve como vitrina para validar el correcto funcionamiento de cada wrapper
 * antes de integrarlos en las vistas de producción (features).
 */
@Component({
  selector: 'app-components-preview',
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    AppButton,
    AppFormField,
    AppStatusBanner,
    AppMediaCard,
    AppSlotGrid,
    AppConfirmModal,
    AppBottomNav,
  ],
  templateUrl: './components-preview.component.html',
  styleUrl: './components-preview.component.css',
})
export class ComponentsPreview {
  protected title = 'CanchApp — Preview de Componentes Reutilizables';

  // --- Formularios ---
  protected emailControl = new FormControl('');
  protected passwordControl = new FormControl('');
  protected dateControl = new FormControl('');
  protected selectControl = new FormControl('');

  // --- Botón (señal para binding de dos vías con model()) ---
  protected isClicked = signal(false);

  // --- Status Banner ---
  protected showSuccessBanner = true;
  protected showWarningBanner = true;

  // --- Media Card ---
  protected selectedCard = signal('');

  // --- Slot Grid (señal para binding de dos vías con model()) ---
  protected selectedSlot = signal('');

  // --- Confirm Modal (señal para binding de dos vías con model()) ---
  protected showConfirmModal = signal(false);

  /** Helper para setValue con cualquier tipo de evento */
  protected setControlValue(control: FormControl, value: unknown): void {
    control.setValue(value as string);
  }

  /** Helper para seleccionar slot con cualquier tipo de evento */
  protected setSelectedSlot(value: unknown): void {
    this.selectedSlot.set(value as string);
  }

  onCardAction(variant: string): void {
    this.selectedCard.set(variant);
  }

  openConfirmModal(): void {
    this.showConfirmModal.set(true);
  }

  closeConfirmModal(): void {
    this.showConfirmModal.set(false);
  }

  onConfirmCancel(): void {
    this.selectedSlot.set('');
    this.closeConfirmModal();
  }

  onRouteChange(route: unknown): void {
    // Placeholder para navegación futura
    console.log('Ruta seleccionada:', route);
  }

  showError(control: {
    invalid: boolean;
    errors: Record<string, unknown> | null;
  }): boolean {
    return !!control?.invalid && !!control?.errors;
  }
}
