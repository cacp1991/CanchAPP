import '@angular/compiler';
import { FormControl, FormGroup } from '@angular/forms';
import { describe, expect, it } from 'vitest';
import {
  alphanumericPasswordValidator,
  fullNameValidator,
  futureOrTodayDateValidator,
  getTodayIsoDate,
  integerRangeValidator,
  passwordMatchValidator,
  positiveNumberValidator,
  strictEmailValidator,
  strictFutureDateValidator,
} from './validators';

describe('CanchApp form validators', () => {
  it('validates full name letters, spaces, and length 3..60 (CA-01.2)', () => {
    const validator = fullNameValidator();
    expect(validator(new FormControl('Al'))).toEqual({ invalidFullName: true });
    expect(validator(new FormControl('Cristian 123'))).toEqual({
      invalidFullName: true,
    });
    expect(validator(new FormControl('Cristian Calderón'))).toBeNull();
  });

  it('validates strict email format (CA-01.3)', () => {
    const validator = strictEmailValidator();
    expect(validator(new FormControl('correo-invalido'))).toEqual({
      invalidEmail: true,
    });
    expect(validator(new FormControl('usuario@dominio.com'))).toBeNull();
  });

  it('validates alphanumeric password 8..16 with letter and number (CA-01.4)', () => {
    const validator = alphanumericPasswordValidator();
    expect(validator(new FormControl('abc123'))).toEqual({
      invalidPassword: true,
    });
    expect(validator(new FormControl('sololetras'))).toEqual({
      invalidPassword: true,
    });
    expect(validator(new FormControl('12345678'))).toEqual({
      invalidPassword: true,
    });
    expect(validator(new FormControl('CanchApp123'))).toBeNull();
  });

  it('validates matching passwords (CA-01.5)', () => {
    const group = new FormGroup(
      {
        password: new FormControl('CanchApp123'),
        confirmPassword: new FormControl('OtroValor1'),
      },
      { validators: passwordMatchValidator('password', 'confirmPassword') },
    );
    expect(group.errors).toEqual({ passwordMismatch: true });
    group.controls.confirmPassword.setValue('CanchApp123');
    expect(group.errors).toBeNull();
  });

  it('blocks past dates for bookings and requires future dates for tournaments (CA-10.2, CA-16.2)', () => {
    const bookingDate = futureOrTodayDateValidator();
    const tournamentDate = strictFutureDateValidator();
    const today = getTodayIsoDate();

    expect(bookingDate(new FormControl('2020-01-01'))).toEqual({
      pastDate: true,
    });
    expect(bookingDate(new FormControl(today))).toBeNull();
    expect(tournamentDate(new FormControl(today))).toEqual({
      notFutureDate: true,
    });
    expect(tournamentDate(new FormControl('2099-12-31'))).toBeNull();
  });

  it('validates positive price and tournament spots integer range 2..64 (CA-15.2, CA-16.2)', () => {
    const positive = positiveNumberValidator();
    const spots = integerRangeValidator(2, 64);

    expect(positive(new FormControl(0))).toEqual({ positiveNumber: true });
    expect(positive(new FormControl(95000))).toBeNull();

    expect(spots(new FormControl(1))).toEqual({
      integerRange: { min: 2, max: 64 },
    });
    expect(spots(new FormControl(65))).toEqual({
      integerRange: { min: 2, max: 64 },
    });
    expect(spots(new FormControl(16))).toBeNull();
  });
});
