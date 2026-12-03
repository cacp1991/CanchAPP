import { describe, it, expect, beforeEach } from 'vitest';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { AppButton } from './app-button.component';

describe('AppButton', () => {
  let fixture: ComponentFixture<AppButton>;
  let component: AppButton;

  beforeEach(() => {
    fixture = TestBed.createComponent(AppButton);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should render label and icon', () => {
    fixture.componentRef.setInput('label', 'Ingresar');
    fixture.componentRef.setInput('icon', 'pi pi-sign-in');
    fixture.detectChanges();

    const button: HTMLElement = fixture.nativeElement.querySelector('button');
    expect(button.textContent).toContain('Ingresar');
    expect(button.querySelector('.pi-sign-in')).toBeTruthy();
  });

  it('should apply custom colors', () => {
    fixture.componentRef.setInput('bgColor', '#FF0000');
    fixture.componentRef.setInput('textColor', '#FFFFFF');
    fixture.detectChanges();

    const button: HTMLElement = fixture.nativeElement.querySelector('button');
    expect(button.style.backgroundColor).toBe('rgb(255, 0, 0)');
    expect(button.style.color).toBe('rgb(255, 255, 255)');
  });

  it('should disable button when disabled() is true', () => {
    fixture.componentRef.setInput('disabled', true);
    fixture.detectChanges();

    const button: HTMLButtonElement =
      fixture.nativeElement.querySelector('button');
    expect(button.disabled).toBe(true);
  });
});
