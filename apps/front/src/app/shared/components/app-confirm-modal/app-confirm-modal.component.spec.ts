import { ComponentFixture, TestBed } from '@angular/core/testing';
import { AppConfirmModal } from './app-confirm-modal.component';

describe('AppConfirmModal', () => {
  let fixture: ComponentFixture<AppConfirmModal>;
  let component: AppConfirmModal;

  beforeEach(() => {
    fixture = TestBed.createComponent(AppConfirmModal);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should render title and message', () => {
    component.title = '¿Cancelar reserva?';
    component.message = '¿Seguro que quieres cancelar esta reserva?';
    fixture.detectChanges();

    const title: HTMLElement = fixture.nativeElement.querySelector('.modal-title');
    const message: HTMLElement = fixture.nativeElement.querySelector('.modal-message');
    expect(title.textContent).toContain('¿Cancelar reserva?');
    expect(message.textContent).toContain('¿Seguro que quieres cancelar esta reserva?');
  });

  it('should detect critical when accentColor is yellow', () => {
    component.accentColor = '#EAB308';
    expect(component.isCritical()).toBeTrue();
  });

  it('should emit onConfirm and close when confirm() is called', () => {
    const emitSpy = vi.spyOn(component.onConfirm, 'emit');
    component.visible.set(true);
    component.confirm();
    expect(component.visible()).toBe(false);
    expect(emitSpy).toHaveBeenCalledWith(true);
  });

  it('should emit onClose and close when cancel() is called', () => {
    const emitSpy = vi.spyOn(component.onClose, 'emit');
    component.visible.set(true);
    component.cancel();
    expect(component.visible()).toBe(false);
    expect(emitSpy).toHaveBeenCalledWith(true);
  });

  it('should get preset for cancellation severity', () => {
    const preset = component.getPreset('cancellation');
    expect(preset.title).toContain('¿Seguro que quieres cancelar esta reserva?');
  });
});
