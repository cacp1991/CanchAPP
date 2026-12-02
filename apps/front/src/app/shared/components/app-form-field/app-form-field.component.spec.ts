import { describe, it, expect, beforeEach } from 'vitest';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { FormControl, Validators } from '@angular/forms';
import { AppFormField } from './app-form-field.component';

describe('AppFormField', () => {
  let fixture: ComponentFixture<AppFormField>;
  let component: AppFormField;

  beforeEach(() => {
    fixture = TestBed.createComponent(AppFormField);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should render label and input', () => {
    fixture.componentRef.setInput('label', 'Correo electrónico');
    fixture.componentRef.setInput('type', 'email');
    fixture.detectChanges();

    const label: HTMLElement =
      fixture.nativeElement.querySelector('.form-field-label');
    expect(label.textContent).toContain('Correo electrónico');
  });

  it('should resolve custom placeholder over default type placeholder', () => {
    fixture.componentRef.setInput('type', 'date');
    fixture.detectChanges();
    expect(component.resolvedPlaceholder()).toBe('YYYY-MM-DD');

    fixture.componentRef.setInput('placeholder', 'Fecha inicio');
    fixture.detectChanges();
    expect(component.resolvedPlaceholder()).toBe('Fecha inicio');
  });

  it('should require minDate for date type', () => {
    fixture.componentRef.setInput('type', 'date');
    expect(component.requiresMinDate()).toBe(true);

    fixture.componentRef.setInput('type', 'text');
    expect(component.requiresMinDate()).toBe(false);
  });

  it('should reactively expose validation error text when touched and invalid', () => {
    const ctrl = new FormControl('', Validators.required);
    fixture.componentRef.setInput('control', ctrl);
    fixture.componentRef.setInput('errorMap', {
      required: 'Este campo es obligatorio',
    });
    fixture.detectChanges();

    expect(component.showError()).toBe(false);

    ctrl.markAsTouched();
    fixture.detectChanges();
    expect(component.showError()).toBe(true);
    expect(component.errorText()).toBe('Este campo es obligatorio');
  });
});
