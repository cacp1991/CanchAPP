import { ComponentFixture, TestBed } from '@angular/core/testing';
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
    component.label = 'Correo electrónico';
    component.type = 'text';
    fixture.detectChanges();

    const label: HTMLElement = fixture.nativeElement.querySelector('.form-field-label');
    expect(label.textContent).toContain('Correo electrónico');
  });

  it('should resolve placeholder by type', () => {
    component.type = 'date';
    fixture.detectChanges();
    expect(component.placeholder()).toBe('YYYY-MM-DD');
  });

  it('should require minDate for date type', () => {
    component.type = 'date';
    expect(component.requiresMinDate()).toBeTrue();

    component.type = 'text';
    expect(component.requiresMinDate()).toBeFalse();
  });
});
