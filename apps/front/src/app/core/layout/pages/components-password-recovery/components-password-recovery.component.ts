import {
  Component,
  computed,
  DestroyRef,
  inject,
  input,
  OnInit,
  output,
  signal,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import {
  FormControl,
  FormGroup,
  ReactiveFormsModule,
  Validators,
} from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { AppButton } from '../../../../shared/components/app-button/app-button.component';
import { AppFormField } from '../../../../shared/components/app-form-field/app-form-field.component';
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
  imports: [ReactiveFormsModule, AppFormField, AppButton, AppStatusBanner],
  templateUrl: './components-password-recovery.component.html',
  styleUrl: './components-password-recovery.component.css',
  providers: [ComponentsPasswordRecoveryService],
})
export class ComponentsPasswordRecoveryComponent implements OnInit {
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute, { optional: true });
  private readonly destroyRef = inject(DestroyRef);
  protected readonly recoveryService = inject(
    ComponentsPasswordRecoveryService,
  );

  protected readonly texts = RECOVERY_TEXTS;
  protected readonly colors = RECOVERY_COLORS;
  protected readonly errorMaps = RECOVERY_ERROR_MAPS;

  readonly overlay = input<boolean>(false);
  readonly closed = output<void>();

  readonly resetToken = signal<string>('');
  readonly currentStep = computed<1 | 2>(() =>
    this.resetToken().trim().length > 0 ? 2 : 1,
  );
  readonly step1Banner = signal<RecoveryBannerState | null>(null);
  readonly step2Banner = signal<RecoveryBannerState | null>(null);
  readonly isSubmitting = signal<boolean>(false);

  ngOnInit(): void {
    this.route?.queryParamMap
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((params) => {
        const token = (params.get('token') ?? '').trim();
        this.resetToken.set(token);
        if (token) {
          this.step2Banner.set(null);
          void this.verifyToken(token);
        }
      });
  }

  private async verifyToken(token: string): Promise<void> {
    const invalidResult =
      await this.recoveryService.validateRecoveryToken(token);
    if (invalidResult) {
      this.step2Banner.set(invalidResult.banner);
    }
  }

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

  async onRequestLink(): Promise<void> {
    if (this.isSubmitting()) return;
    if (this.requestForm.invalid) {
      this.requestForm.markAllAsTouched();
      return;
    }

    this.isSubmitting.set(true);
    try {
      const { email } = this.requestForm.getRawValue();
      const result = await this.recoveryService.requestResetLink(email);
      this.step1Banner.set(result.banner);
    } finally {
      this.isSubmitting.set(false);
    }
  }

  async onSavePassword(): Promise<void> {
    if (this.isSubmitting()) return;
    if (this.resetForm.invalid) {
      this.resetForm.markAllAsTouched();
      return;
    }

    this.isSubmitting.set(true);
    try {
      const { newPassword } = this.resetForm.getRawValue();
      const result = await this.recoveryService.updatePassword(
        newPassword,
        Date.now(),
        this.resetToken(),
      );
      this.step2Banner.set(result.banner);

      if (result.ok) {
        this.resetForm.reset({
          newPassword: '',
          confirmPassword: '',
        });
      }
    } finally {
      this.isSubmitting.set(false);
    }
  }

  goToStep1(): void {
    this.step2Banner.set(null);
    this.resetToken.set('');
    void this.router.navigate(['/auth/recuperar']);
  }

  goToLogin(): void {
    if (this.overlay()) {
      this.closed.emit();
      return;
    }
    void this.router.navigate(['/auth']);
  }
}
