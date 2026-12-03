import { Component, inject, signal } from '@angular/core';
import {
  FormControl,
  FormGroup,
  ReactiveFormsModule,
  Validators,
} from '@angular/forms';
import { Router } from '@angular/router';
import { SessionService } from '../../../../core/auth/session.service';
import { AppButton } from '../../../../shared/components/app-button/app-button.component';
import { AppConfirmModal } from '../../../../shared/components/app-confirm-modal/app-confirm-modal.component';
import { AppFormField } from '../../../../shared/components/app-form-field/app-form-field.component';
import { AppSlotGrid } from '../../../../shared/components/app-slot-grid/app-slot-grid.component';
import { AppStatusBanner } from '../../../../shared/components/app-status-banner/app-status-banner.component';
import { ComponentsPasswordRecoveryComponent } from '../components-password-recovery/components-password-recovery.component';
import {
  AUTH_BRAND,
  AUTH_COLORS,
  AUTH_DEMO_USERS,
  AUTH_ERROR_MAPS,
  AUTH_LABELS,
  AUTH_MODAL_DEFAULTS,
  AUTH_MODAL_PRESETS,
  AUTH_PATTERNS,
  AUTH_REGISTER_PRESETS,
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
    ComponentsPasswordRecoveryComponent,
  ],
  templateUrl: './auth.component.html',
  styleUrl: './auth.component.css',
  providers: [AuthService],
  host: {
    '(document:keydown.escape)': 'closeRecoveryOverlay()',
  },
})
export class AuthComponent {
  private readonly router = inject(Router);
  private readonly sessionService = inject(SessionService);
  protected readonly authService = inject(AuthService);

  protected readonly brand = AUTH_BRAND;
  protected readonly colors = AUTH_COLORS;
  protected readonly labels = AUTH_LABELS;
  protected readonly tabs = AUTH_TABS;
  protected readonly errorMaps = AUTH_ERROR_MAPS;

  readonly activeTab = signal<AuthTab>('login');
  readonly banner = signal<AuthBannerState | null>(null);
  readonly registerBanner = signal<AuthBannerState | null>(null);
  readonly showValidationsDemo = signal<boolean>(false);
  readonly showRequiredBanner = signal<boolean>(false);
  readonly modal = signal<AuthModalState>(AUTH_MODAL_DEFAULTS);
  readonly showRecoveryOverlay = signal<boolean>(false);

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
    this.registerBanner.set(null);
    this.showValidationsDemo.set(false);
    this.showRequiredBanner.set(false);
  }

  onShowValidationsDemo(): void {
    this.registerBanner.set(null);
    this.showRequiredBanner.set(false);
    this.showValidationsDemo.set(true);
    this.registerForm.patchValue({ ...AUTH_REGISTER_PRESETS.invalid });
    Object.values(this.registerForm.controls).forEach((ctrl) => {
      ctrl.markAsDirty();
      ctrl.markAsTouched();
    });
    this.registerForm.updateValueAndValidity();
  }

  onFillValidRegisterData(): void {
    this.showValidationsDemo.set(false);
    this.showRequiredBanner.set(false);
    this.registerBanner.set(null);
    this.registerForm.patchValue({ ...AUTH_REGISTER_PRESETS.valid });
    this.registerForm.markAsPristine();
    this.registerForm.markAsUntouched();
    this.registerForm.updateValueAndValidity();
  }

  onLoginSubmit(): void {
    const { email } = this.loginForm.getRawValue();
    const fallbackUser = AUTH_DEMO_USERS[0];
    this.sessionService.login({
      id: fallbackUser.id,
      fullName: fallbackUser.fullName,
      email: email.trim() || fallbackUser.email,
      role: fallbackUser.role,
    });
    void this.router.navigateByUrl('/explorar');
  }

  onRegisterSubmit(): void {
    if (this.registerForm.invalid) {
      this.registerForm.markAllAsTouched();
      const hasRequired = Object.values(this.registerForm.controls).some(
        (ctrl) => !!ctrl.errors?.['required'],
      );
      this.showRequiredBanner.set(hasRequired);
      return;
    }

    const { fullName, email, password, role } = this.registerForm.getRawValue();
    const result = this.authService.register({
      fullName,
      email,
      password,
      role,
    });
    this.showValidationsDemo.set(false);
    this.showRequiredBanner.set(false);
    this.registerBanner.set(result.banner);
    const user = this.authService.currentUser();
    if (result.ok && user) {
      this.sessionService.login(user);
    }
  }

  onSimulateError(): void {
    const result = this.authService.triggerSimulatedError();
    this.banner.set(result.banner);
  }

  onGuestExplore(): void {
    this.sessionService.logout();
    const result = this.authService.enterGuestMode();
    this.banner.set(result.banner);
    void this.router.navigateByUrl('/explorar');
  }

  goToRecovery(): void {
    this.showRecoveryOverlay.set(true);
  }

  closeRecoveryOverlay(): void {
    this.showRecoveryOverlay.set(false);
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
      const result = this.authService.completeGoogleLogin(true);
      this.banner.set(result.banner);
      const user = this.authService.currentUser();
      if (result.ok && user) {
        this.sessionService.login(user);
        void this.router.navigateByUrl('/explorar');
      }
    } else if (kind === 'biometric') {
      const result = this.authService.handleBiometricAttempt(true);
      this.banner.set(result.banner);
      const user = this.authService.currentUser();
      if (result.ok && user) {
        this.sessionService.login(user);
        void this.router.navigateByUrl('/explorar');
      }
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
