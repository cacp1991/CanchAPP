import {
  Component,
  effect,
  inject,
  input,
  model,
  output,
  signal,
} from '@angular/core';
import {
  FormControl,
  FormGroup,
  ReactiveFormsModule,
  Validators,
} from '@angular/forms';
import { AppButton } from '../app-button/app-button.component';
import { AppFormField } from '../app-form-field/app-form-field.component';
import { AppSlotGrid } from '../app-slot-grid/app-slot-grid.component';
import { AppStatusBanner } from '../app-status-banner/app-status-banner.component';
import {
  APP_BIOMETRIC_MODAL_COLORS,
  APP_BIOMETRIC_MODAL_CONFIG,
  APP_BIOMETRIC_MODAL_ERRORS,
  APP_BIOMETRIC_MODAL_TABS,
  APP_BIOMETRIC_MODAL_TEXTS,
} from './consts/app-biometric-modal.const';
import type {
  BiometricAuthSuccessPayload,
  BiometricBannerState,
  BiometricEnrollStep,
  BiometricModalTab,
} from './interfaz/app-biometric-modal.interfaz';
import { AppBiometricModalService } from './services/app-biometric-modal.service';

/**
 * Modal biométrico WebAuthn (Huella digital / Face ID + confirmación por código SMTP).
 */
@Component({
  selector: 'app-biometric-modal',
  standalone: true,
  imports: [
    ReactiveFormsModule,
    AppButton,
    AppFormField,
    AppSlotGrid,
    AppStatusBanner,
  ],
  templateUrl: './app-biometric-modal.component.html',
  styleUrl: './app-biometric-modal.component.css',
  providers: [AppBiometricModalService],
  host: {
    '(document:keydown.escape)': 'onEscape()',
  },
})
export class AppBiometricModal {
  private readonly bioService = inject(AppBiometricModalService);

  readonly visible = model<boolean>(false);
  readonly initialEmail = input<string>('');

  readonly authenticated = output<BiometricAuthSuccessPayload>();
  readonly fallbackToEmailCode = output<string>();
  readonly closed = output<boolean>();

  protected readonly colors = APP_BIOMETRIC_MODAL_COLORS;
  protected readonly tabs = APP_BIOMETRIC_MODAL_TABS;
  protected readonly texts = APP_BIOMETRIC_MODAL_TEXTS;
  protected readonly errorMaps = APP_BIOMETRIC_MODAL_ERRORS;

  readonly activeTab = signal<BiometricModalTab>('login');
  readonly enrollStep = signal<BiometricEnrollStep>('device');
  readonly loading = signal<boolean>(false);
  readonly banner = signal<BiometricBannerState | null>(null);

  readonly emailControl = new FormControl<string>('', {
    nonNullable: true,
    validators: [
      Validators.required,
      Validators.email,
      Validators.pattern(APP_BIOMETRIC_MODAL_CONFIG.emailPattern),
    ],
  });

  readonly deviceNameControl = new FormControl<string>('', {
    nonNullable: true,
  });

  readonly otpCodeControl = new FormControl<string>('', {
    nonNullable: true,
    validators: [
      Validators.required,
      Validators.pattern(APP_BIOMETRIC_MODAL_CONFIG.otpCodePattern),
    ],
  });

  readonly loginForm = new FormGroup({
    email: this.emailControl,
  });

  readonly enrollForm = new FormGroup({
    email: this.emailControl,
    deviceName: this.deviceNameControl,
  });

  readonly otpForm = new FormGroup({
    code: this.otpCodeControl,
  });

  constructor() {
    effect(() => {
      if (!this.visible()) {
        return;
      }
      const seed =
        this.initialEmail().trim() || this.bioService.getRememberedEmail();
      if (seed && !this.emailControl.value.trim()) {
        this.emailControl.setValue(seed);
      }
      if (!this.deviceNameControl.value.trim()) {
        this.deviceNameControl.setValue(this.bioService.detectDeviceName());
      }
      this.banner.set(null);
      this.loading.set(false);
    });
  }

  onTabChange(value: unknown): void {
    const nextTab: BiometricModalTab = value === 'enroll' ? 'enroll' : 'login';
    this.activeTab.set(nextTab);
    this.enrollStep.set('device');
    this.otpCodeControl.reset('');
    this.banner.set(null);
  }

  onEscape(): void {
    if (this.visible()) {
      this.closeModal();
    }
  }

  closeModal(): void {
    this.visible.set(false);
    this.loading.set(false);
    this.closed.emit(true);
  }

  dismissBanner(): void {
    this.banner.set(null);
  }

  resetEnrollFlow(): void {
    this.enrollStep.set('device');
    this.otpCodeControl.reset('');
    this.banner.set(null);
  }

  useEmailCodeFallback(): void {
    const email = this.emailControl.value.trim();
    this.visible.set(false);
    this.loading.set(false);
    this.fallbackToEmailCode.emit(email);
  }

  async onAuthenticateSubmit(): Promise<void> {
    if (this.emailControl.invalid) {
      this.emailControl.markAllAsTouched();
      return;
    }

    this.loading.set(true);
    const result = await this.bioService.authenticateWithBiometrics(
      this.emailControl.value,
    );
    this.loading.set(false);
    this.banner.set(result.banner);

    if (result.ok && result.authPayload) {
      this.visible.set(false);
      this.authenticated.emit(result.authPayload);
    }
  }

  async onEnrollSubmit(): Promise<void> {
    if (this.emailControl.invalid) {
      this.emailControl.markAllAsTouched();
      return;
    }

    this.loading.set(true);
    const result = await this.bioService.enrollBiometrics(
      this.emailControl.value,
      this.deviceNameControl.value,
    );
    this.loading.set(false);
    this.banner.set(result.banner);

    if (result.ok && result.nextEnrollStep) {
      this.otpCodeControl.reset('');
      this.enrollStep.set(result.nextEnrollStep);
    }
  }

  async onConfirmOtpSubmit(): Promise<void> {
    if (this.otpCodeControl.invalid) {
      this.otpCodeControl.markAllAsTouched();
      return;
    }

    this.loading.set(true);
    const result = await this.bioService.confirmBiometricEmailCode(
      this.emailControl.value,
      this.otpCodeControl.value,
    );
    this.loading.set(false);
    this.banner.set(result.banner);

    if (result.ok) {
      this.otpCodeControl.reset('');
      this.enrollStep.set(result.nextEnrollStep ?? 'device');
      if (result.switchToLoginTab) {
        this.activeTab.set('login');
      }
    }
  }
}
