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
    fixture.componentRef.setInput('visible', true);
    fixture.componentRef.setInput('title', '¿Cancelar reserva?');
    fixture.componentRef.setInput(
      'message',
      '¿Seguro que quieres cancelar esta reserva?',
    );
    fixture.detectChanges();

    const title: HTMLElement =
      fixture.nativeElement.querySelector('.modal-title');
    const message: HTMLElement =
      fixture.nativeElement.querySelector('.modal-message');
    expect(title.textContent).toContain('¿Cancelar reserva?');
    expect(message.textContent).toContain(
      '¿Seguro que quieres cancelar esta reserva?',
    );
  });

  it('should detect critical when accentColor is yellow', () => {
    fixture.componentRef.setInput('accentColor', '#EAB308');
    fixture.detectChanges();
    expect(component.isCritical()).toBe(true);
  });

  it('should emit confirmed and close when confirm() is called', () => {
    const emitSpy = vi.spyOn(component.confirmed, 'emit');
    component.visible.set(true);
    component.confirm();
    expect(component.visible()).toBe(false);
    expect(emitSpy).toHaveBeenCalledWith(true);
  });

  it('should emit closed and close when cancel() is called', () => {
    const emitSpy = vi.spyOn(component.closed, 'emit');
    component.visible.set(true);
    component.cancel();
    expect(component.visible()).toBe(false);
    expect(emitSpy).toHaveBeenCalledWith(true);
  });

  it('should close on backdrop click only when target equals currentTarget', () => {
    const emitSpy = vi.spyOn(component.closed, 'emit');
    const overlay = document.createElement('div');
    const inner = document.createElement('div');

    component.visible.set(true);
    component.onOverlayClick({
      target: inner,
      currentTarget: overlay,
    } as unknown as MouseEvent);
    expect(component.visible()).toBe(true);
    expect(emitSpy).not.toHaveBeenCalled();

    component.onOverlayClick({
      target: overlay,
      currentTarget: overlay,
    } as unknown as MouseEvent);
    expect(component.visible()).toBe(false);
    expect(emitSpy).toHaveBeenCalledWith(true);
  });

  it('should get preset for cancellation severity', () => {
    const preset = component.getPreset('cancellation');
    expect(preset.title).toContain(
      '¿Seguro que quieres cancelar esta reserva?',
    );
  });
});
