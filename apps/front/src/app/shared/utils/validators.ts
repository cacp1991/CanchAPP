import { AbstractControl, ValidationErrors, ValidatorFn } from '@angular/forms';

const FULL_NAME_PATTERN = /^[A-Za-zÁÉÍÓÚáéíóúÑñÜü\s]+$/;
const STRICT_EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const ALPHANUMERIC_PASSWORD_PATTERN =
  /^(?=.*[A-Za-z])(?=.*\d)[A-Za-z\d]{8,16}$/;

export function getTodayIsoDate(): string {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function fullNameValidator(): ValidatorFn {
  return (control: AbstractControl): ValidationErrors | null => {
    const raw = String(control.value ?? '').trim();
    if (!raw) {
      return null;
    }
    if (raw.length < 3 || raw.length > 60 || !FULL_NAME_PATTERN.test(raw)) {
      return { invalidFullName: true };
    }
    return null;
  };
}

export function strictEmailValidator(): ValidatorFn {
  return (control: AbstractControl): ValidationErrors | null => {
    const raw = String(control.value ?? '').trim();
    if (!raw) {
      return null;
    }
    return STRICT_EMAIL_PATTERN.test(raw) ? null : { invalidEmail: true };
  };
}

export function alphanumericPasswordValidator(): ValidatorFn {
  return (control: AbstractControl): ValidationErrors | null => {
    const raw = String(control.value ?? '');
    if (!raw) {
      return null;
    }
    return ALPHANUMERIC_PASSWORD_PATTERN.test(raw)
      ? null
      : { invalidPassword: true };
  };
}

export function passwordMatchValidator(
  controlName: string,
  matchControlName: string,
): ValidatorFn {
  return (group: AbstractControl): ValidationErrors | null => {
    const primary = group.get(controlName);
    const confirmation = group.get(matchControlName);
    if (!primary || !confirmation) {
      return null;
    }
    const primaryValue = String(primary.value ?? '');
    const confirmValue = String(confirmation.value ?? '');
    if (!confirmValue) {
      return null;
    }
    if (primaryValue !== confirmValue) {
      confirmation.setErrors({
        ...(confirmation.errors ?? {}),
        passwordMismatch: true,
      });
      return { passwordMismatch: true };
    }
    if (confirmation.errors?.['passwordMismatch']) {
      const rest = { ...confirmation.errors };
      delete rest['passwordMismatch'];
      confirmation.setErrors(Object.keys(rest).length ? rest : null);
    }
    return null;
  };
}

export function futureOrTodayDateValidator(): ValidatorFn {
  return (control: AbstractControl): ValidationErrors | null => {
    const raw = String(control.value ?? '').trim();
    if (!raw) {
      return null;
    }
    return raw < getTodayIsoDate() ? { pastDate: true } : null;
  };
}

export function strictFutureDateValidator(): ValidatorFn {
  return (control: AbstractControl): ValidationErrors | null => {
    const raw = String(control.value ?? '').trim();
    if (!raw) {
      return null;
    }
    return raw <= getTodayIsoDate() ? { notFutureDate: true } : null;
  };
}

export function positiveNumberValidator(): ValidatorFn {
  return (control: AbstractControl): ValidationErrors | null => {
    const raw = control.value;
    if (raw === null || raw === undefined || raw === '') {
      return null;
    }
    const parsed = Number(raw);
    return Number.isFinite(parsed) && parsed > 0
      ? null
      : { positiveNumber: true };
  };
}

export function integerRangeValidator(min: number, max: number): ValidatorFn {
  return (control: AbstractControl): ValidationErrors | null => {
    const raw = control.value;
    if (raw === null || raw === undefined || raw === '') {
      return null;
    }
    const parsed = Number(raw);
    if (!Number.isInteger(parsed) || parsed < min || parsed > max) {
      return { integerRange: { min, max } };
    }
    return null;
  };
}
