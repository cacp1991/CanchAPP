import { Component, inject, input, output, signal } from '@angular/core';
import {
  FormControl,
  FormGroup,
  ReactiveFormsModule,
  Validators,
} from '@angular/forms';
import { Router } from '@angular/router';
import { AppButton } from '../../../../shared/components/app-button/app-button.component';
import { AppFormField } from '../../../../shared/components/app-form-field/app-form-field.component';
import { AppSidebarNav } from '../../../../shared/components/app-sidebar-nav/app-sidebar-nav.component';
import { AppStatusBanner } from '../../../../shared/components/app-status-banner/app-status-banner.component';
import {
  RECOVERY_COLORS,
  RECOVERY_ERROR_MAPS,
  RECOVERY_PATTERNS,
  RECOVERY_TEXTS,
} from './consts/components-password-recovery.const';
import type { RecoveryBannerState } from './interfaz/components-password-recovery.interfaz';
import { ComponentsPasswordRecoveryService } from './services/components-password-recovery.service';

/**
 * Página Recuperar contraseña en dos pasos (HU-05: CA-05.1 a CA-05.6).
 * Reutiliza los componentes parametrizados de shared/components.
 */
@Component({
  selector: 'app-components-password-recovery',
  standalone: true,
  imports: [
    ReactiveFormsModule,
    AppSidebarNav,
    AppFormField,
    AppButton,
    AppStatusBanner,
  ],
  templateUrl: './components-password-recovery.component.html',
  styleUrl: './components-password-recovery.component.css',
  providers: [ComponentsPasswordRecoveryService],
})
export class ComponentsPasswordRecoveryComponent {
  private readonly router = inject(Router);
  protected readonly recoveryService = inject(
    ComponentsPasswordRecoveryService,
  );

  protected readonly texts = RECOVERY_TEXTS;
  protected readonly colors = RECOVERY_COLORS;
  protected readonly errorMaps = RECOVERY_ERROR_MAPS;

  readonly overlay = input<boolean>(false);
  readonly closed = output<void>();

  readonly step1Banner = signal<RecoveryBannerState | null>(null);
  readonly step2Banner = signal<RecoveryBannerState | null>(null);

  readonly requestForm = new FormGroup({
    email: new FormControl<string>('', {
      nonNullable: true,
      validators: [
        Validators.required,
        Validators.email,
        Validators.pattern(RECOVERY_PATTERNS.email),
      ],
    }),
  });

  readonly resetForm = new FormGroup(
    {
      newPassword: new FormControl<string>('', {
        nonNullable: true,
        validators: [
          Validators.required,
          Validators.pattern(RECOVERY_PATTERNS.password),
        ],
      }),
      confirmPassword: new FormControl<string>('', {
        nonNullable: true,
        validators: [Validators.required],
      }),
    },
    {
      validators: [
        ComponentsPasswordRecoveryService.passwordMatchValidator(
          'newPassword',
          'confirmPassword',
        ),
      ],
    },
  );

  onRequestLink(): void {
    if (this.requestForm.invalid) {
      this.requestForm.markAllAsTouched();
      return;
    }

    const { email } = this.requestForm.getRawValue();
    const result = this.recoveryService.requestResetLink(email);
    this.step1Banner.set(result.banner);
  }

  onSavePassword(): void {
    if (this.resetForm.invalid) {
      this.resetForm.markAllAsTouched();
      return;
    }

    const { newPassword } = this.resetForm.getRawValue();
    const result = this.recoveryService.updatePassword(newPassword);
    this.step2Banner.set(result.banner);

    if (result.ok) {
      this.resetForm.reset({
        newPassword: '',
        confirmPassword: '',
      });
    }
  }

  goToLogin(): void {
    if (this.overlay()) {
      this.closed.emit();
      return;
    }
    void this.router.navigate(['/auth']);
  }
}
