import { Component, inject, signal } from '@angular/core';
import {
  FormControl,
  FormGroup,
  ReactiveFormsModule,
  Validators,
} from '@angular/forms';
import { AppButton } from '../../../../shared/components/app-button/app-button.component';
import { AppConfirmModal } from '../../../../shared/components/app-confirm-modal/app-confirm-modal.component';
import { AppFormField } from '../../../../shared/components/app-form-field/app-form-field.component';
import { AppSlotGrid } from '../../../../shared/components/app-slot-grid/app-slot-grid.component';
import { AppStatusBanner } from '../../../../shared/components/app-status-banner/app-status-banner.component';
import {
  AUTH_BRAND,
  AUTH_COLORS,
  AUTH_ERROR_MAPS,
  AUTH_LABELS,
  AUTH_MODAL_DEFAULTS,
  AUTH_MODAL_PRESETS,
  AUTH_PATTERNS,
  AUTH_ROLES,
  AUTH_TABS,
} from './consts/auth.const';
import type {
  AuthBannerState,
  AuthModalKind,
  AuthModalState,
  AuthTab,
  UserRole,
} from './interfaz/auth.interfaz';
import { AuthService } from './services/auth.service';

/**
 * Página de autenticación de CanchApp (HU-01 a HU-06).
 * Reutiliza los componentes parametrizados de shared/components sobre PrimeNG.
 */
@Component({
  selector: 'app-auth',
  standalone: true,
  imports: [
    ReactiveFormsModule,
    AppSlotGrid,
    AppButton,
    AppFormField,
    AppStatusBanner,
    AppConfirmModal,
  ],
  templateUrl: './auth.component.html',
  styleUrl: './auth.component.css',
  providers: [AuthService],
})
export class AuthComponent {
  protected readonly authService = inject(AuthService);

  protected readonly brand = AUTH_BRAND;
  protected readonly colors = AUTH_COLORS;
  protected readonly labels = AUTH_LABELS;
  protected readonly tabs = AUTH_TABS;
  protected readonly roles = AUTH_ROLES;
  protected readonly errorMaps = AUTH_ERROR_MAPS;

  readonly activeTab = signal<AuthTab>('login');
  readonly banner = signal<AuthBannerState | null>(null);
  readonly modal = signal<AuthModalState>(AUTH_MODAL_DEFAULTS);

  readonly loginForm = new FormGroup({
    email: new FormControl<string>('', {
      nonNullable: true,
      validators: [
        Validators.required,
        Validators.email,
        Validators.pattern(AUTH_PATTERNS.email),
      ],
    }),
    password: new FormControl<string>('', {
      nonNullable: true,
      validators: [Validators.required],
    }),
  });

  readonly registerForm = new FormGroup(
    {
      fullName: new FormControl<string>('', {
        nonNullable: true,
        validators: [
          Validators.required,
          Validators.pattern(AUTH_PATTERNS.fullName),
        ],
      }),
      email: new FormControl<string>('', {
        nonNullable: true,
        validators: [
          Validators.required,
          Validators.email,
          Validators.pattern(AUTH_PATTERNS.email),
          this.authService.uniqueEmailValidator(),
        ],
      }),
      password: new FormControl<string>('', {
        nonNullable: true,
        validators: [
          Validators.required,
          Validators.pattern(AUTH_PATTERNS.password),
        ],
      }),
      confirmPassword: new FormControl<string>('', {
        nonNullable: true,
        validators: [Validators.required],
      }),
      role: new FormControl<UserRole>('deportista', {
        nonNullable: true,
      }),
    },
    {
      validators: [
        AuthService.passwordMatchValidator('password', 'confirmPassword'),
      ],
    },
  );

  onTabChange(value: unknown): void {
    const nextTab: AuthTab = value === 'register' ? 'register' : 'login';
    this.activeTab.set(nextTab);
    this.banner.set(null);
  }

  onRoleChange(value: unknown): void {
    const nextRole: UserRole = value === 'admin' ? 'admin' : 'deportista';
    this.registerForm.controls.role.setValue(nextRole);
  }

  onLoginSubmit(): void {
    if (this.loginForm.invalid) {
      this.loginForm.markAllAsTouched();
      return;
    }

    const { email, password } = this.loginForm.getRawValue();
    const result = this.authService.login({ email, password });
    this.banner.set(result.banner);
  }

  onRegisterSubmit(): void {
    if (this.registerForm.invalid) {
      this.registerForm.markAllAsTouched();
      return;
    }

    const { fullName, email, password, role } = this.registerForm.getRawValue();
    const result = this.authService.register({
      fullName,
      email,
      password,
      role,
    });
    this.banner.set(result.banner);

    if (result.ok) {
      this.registerForm.reset({
        fullName: '',
        email: '',
        password: '',
        confirmPassword: '',
        role: 'deportista',
      });
    }
  }

  onSimulateError(): void {
    const result = this.authService.triggerSimulatedError();
    this.banner.set(result.banner);
  }

  onGuestExplore(): void {
    const result = this.authService.enterGuestMode();
    this.banner.set(result.banner);
  }

  openModal(kind: Exclude<AuthModalKind, null>): void {
    const preset = AUTH_MODAL_PRESETS[kind];
    this.modal.set({ ...preset, visible: true });
  }

  onModalVisibilityChange(visible: boolean): void {
    this.modal.update((state) => ({ ...state, visible }));
  }

  onModalConfirm(): void {
    const kind = this.modal().kind;
    this.closeModal();

    if (kind === 'google') {
      this.banner.set(this.authService.completeGoogleLogin(true).banner);
    } else if (kind === 'biometric') {
      this.banner.set(this.authService.handleBiometricAttempt(true).banner);
    } else if (kind === 'recovery') {
      this.banner.set(this.authService.requestPasswordRecovery().banner);
    }
  }

  onModalCancel(): void {
    const kind = this.modal().kind;
    this.closeModal();

    if (kind === 'google') {
      this.banner.set(this.authService.completeGoogleLogin(false).banner);
    } else if (kind === 'biometric') {
      this.banner.set(this.authService.handleBiometricAttempt(false).banner);
    }
  }

  dismissBanner(): void {
    this.banner.set(null);
  }

  private closeModal(): void {
    this.modal.update((state) => ({ ...state, visible: false }));
  }
}
