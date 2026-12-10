import {
  Component,
  effect,
  ElementRef,
  inject,
  NgZone,
  OnInit,
  signal,
  viewChild,
} from '@angular/core';
import {
  FormControl,
  FormGroup,
  ReactiveFormsModule,
  Validators,
} from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { SessionService } from '../../../../core/auth/session.service';
import { AppButton } from '../../../../shared/components/app-button/app-button.component';
import { AppConfirmModal } from '../../../../shared/components/app-confirm-modal/app-confirm-modal.component';
import { AppFormField } from '../../../../shared/components/app-form-field/app-form-field.component';
import { AppPatternModal } from '../../../../shared/components/app-pattern-modal/app-pattern-modal.component';
import type {
  PatternAuthSuccessPayload,
  PatternModalMode,
  PatternSavedPayload,
} from '../../../../shared/components/app-pattern-modal/interfaz/app-pattern-modal.interfaz';
import { AppSlotGrid } from '../../../../shared/components/app-slot-grid/app-slot-grid.component';
import { AppStatusBanner } from '../../../../shared/components/app-status-banner/app-status-banner.component';
import { ComponentsPasswordRecoveryComponent } from '../components-password-recovery/components-password-recovery.component';
import {
  AUTH_BRAND,
  AUTH_COLORS,
  AUTH_ERROR_MAPS,
  AUTH_LABELS,
  AUTH_MODAL_DEFAULTS,
  AUTH_MODAL_PRESETS,
  AUTH_PATTERNS,
  AUTH_TABS,
} from './consts/auth.const';
import type {
  AuthBannerState,
  AuthModalKind,
  AuthModalState,
  AuthTab,
  GoogleAuthStep,
  GoogleOtpMode,
  RegisterPayload,
  UserRole,
} from './interfaz/auth.interfaz';
import { AuthService } from './services/auth.service';
import { GoogleIdentityService } from './services/google-identity.service';

/**
 * Página de autenticación de CanchApp (HU-01 a HU-06) conectada al backend NestJS.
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
    AppPatternModal,
    ComponentsPasswordRecoveryComponent,
  ],
  templateUrl: './auth.component.html',
  styleUrl: './auth.component.css',
  providers: [AuthService, GoogleIdentityService],
  host: {
    '(document:keydown.escape)': 'closeOverlays()',
  },
})
export class AuthComponent implements OnInit {
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute, { optional: true });
  private readonly sessionService = inject(SessionService);
  private readonly ngZone = inject(NgZone);
  private readonly googleIdentity = inject(GoogleIdentityService);
  protected readonly authService = inject(AuthService);

  protected readonly brand = AUTH_BRAND;
  protected readonly colors = AUTH_COLORS;
  protected readonly labels = AUTH_LABELS;
  protected readonly tabs = AUTH_TABS;
  protected readonly errorMaps = AUTH_ERROR_MAPS;

  readonly activeTab = signal<AuthTab>('login');
  readonly banner = signal<AuthBannerState | null>(null);
  readonly registerBanner = signal<AuthBannerState | null>(null);
  readonly authInitializing = signal<boolean>(true);
  readonly loginLoading = signal<boolean>(false);
  readonly registerLoading = signal<boolean>(false);
  readonly heroImageLoaded = signal<boolean>(false);
  readonly showValidationsDemo = signal<boolean>(false);
  readonly showRequiredBanner = signal<boolean>(false);
  readonly modal = signal<AuthModalState>(AUTH_MODAL_DEFAULTS);
  readonly showRecoveryOverlay = signal<boolean>(false);
  readonly showGoogleOverlay = signal<boolean>(false);
  readonly showBiometricOverlay = signal<boolean>(false);
  readonly patternModalMode = signal<PatternModalMode>('login');
  readonly pendingBiometricPattern = signal<string | null>(null);
  readonly googleStep = signal<GoogleAuthStep>('email');
  readonly googleOtpMode = signal<GoogleOtpMode>('login');
  readonly googleLoading = signal<boolean>(false);
  readonly googleBanner = signal<AuthBannerState | null>(null);
  readonly googleOAuthReady = signal<boolean>(false);
  readonly googleClientId = signal<string | null>(null);
  private readonly pendingGoogleProfile = signal<{
    sub: string;
    email: string;
  } | null>(null);
  private readonly pendingRegisterSubmission = signal<RegisterPayload | null>(
    null,
  );
  readonly googleBtnHost =
    viewChild<ElementRef<HTMLDivElement>>('googleBtnHost');

  constructor() {
    effect(() => {
      const host = this.googleBtnHost();
      const clientId = this.googleClientId();
      if (!host || !clientId) {
        return;
      }

      void this.googleIdentity
        .renderButton(host.nativeElement, clientId, (credential) => {
          this.ngZone.run(() => {
            void this.handleGoogleOAuthCredential(credential);
          });
        })
        .then((rendered) => {
          this.googleOAuthReady.set(rendered);
        });
    });
  }

  async ngOnInit(): Promise<void> {
    if (this.route?.snapshot.queryParamMap.get('reason') === 'inactivity') {
      this.banner.set({
        type: 'warning',
        title: 'Sesión cerrada por inactividad',
        detail:
          'Pasaron 15 minutos sin actividad. Ingresa nuevamente para continuar.',
        accentColor: AUTH_COLORS.warning,
        icon: 'pi pi-clock',
      });
    }

    try {
      const config = await this.authService.getGoogleOAuthConfig();
      if (config.enabled && config.clientId) {
        this.googleClientId.set(config.clientId);
      }
    } finally {
      this.authInitializing.set(false);
    }
  }

  readonly googleEmailControl = new FormControl<string>('', {
    nonNullable: true,
    validators: [
      Validators.required,
      Validators.email,
      Validators.pattern(AUTH_PATTERNS.email),
    ],
  });

  readonly googleNameControl = new FormControl<string>('', {
    nonNullable: true,
  });

  readonly googleCodeControl = new FormControl<string>('', {
    nonNullable: true,
    validators: [
      Validators.required,
      Validators.pattern(AUTH_PATTERNS.googleCode),
    ],
  });

  readonly googleRequestForm = new FormGroup({
    email: this.googleEmailControl,
    fullName: this.googleNameControl,
  });

  readonly googleVerifyForm = new FormGroup({
    code: this.googleCodeControl,
  });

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
      biometricData: new FormControl<string>('', {
        nonNullable: true,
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
    Object.values(this.registerForm.controls).forEach((ctrl) => {
      ctrl.markAsDirty();
      ctrl.markAsTouched();
    });
    this.registerForm.updateValueAndValidity();
  }

  async onLoginSubmit(): Promise<void> {
    if (this.loginForm.invalid) {
      this.loginForm.markAllAsTouched();
      return;
    }

    this.loginLoading.set(true);
    try {
      const result = await this.authService.login(this.loginForm.getRawValue());
      this.banner.set(result.banner);
      if (result.ok && result.user) {
        this.sessionService.login(result.user);
        void this.router.navigateByUrl('/explorar', { replaceUrl: true });
      }
    } finally {
      this.loginLoading.set(false);
    }
  }

  async onRegisterSubmit(): Promise<void> {
    if (this.registerForm.invalid) {
      this.registerForm.markAllAsTouched();
      const hasRequired = Object.values(this.registerForm.controls).some(
        (ctrl) => !!ctrl.errors?.['required'],
      );
      this.showRequiredBanner.set(hasRequired);
      return;
    }

    const { fullName, email, password, role } = this.registerForm.getRawValue();
    const normalizedEmail = email.trim().toLowerCase();
    const pending = this.pendingGoogleProfile();
    const registerPayload: RegisterPayload = {
      fullName: fullName.trim(),
      email: normalizedEmail,
      password,
      role,
      googleSub:
        pending && pending.email === normalizedEmail ? pending.sub : undefined,
    };

    this.showValidationsDemo.set(false);
    this.showRequiredBanner.set(false);
    this.registerBanner.set(null);
    this.pendingRegisterSubmission.set(registerPayload);

    this.registerLoading.set(true);
    let codeResult: Awaited<ReturnType<AuthService['requestGoogleCode']>>;
    try {
      codeResult = await this.authService.requestGoogleCode(
        normalizedEmail,
        registerPayload.fullName,
        'register',
      );
    } finally {
      this.registerLoading.set(false);
    }
    if (!codeResult.ok) {
      this.pendingRegisterSubmission.set(null);
      this.registerBanner.set(codeResult.banner);
      return;
    }

    this.googleOtpMode.set('register-form');
    this.googleEmailControl.setValue(normalizedEmail);
    this.googleNameControl.setValue(registerPayload.fullName);
    this.googleCodeControl.reset('');
    this.googleBanner.set(codeResult.banner);
    this.googleStep.set('code');
    this.showGoogleOverlay.set(true);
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

  openGoogleOverlay(): void {
    const isRegister = this.activeTab() === 'register';
    this.googleOtpMode.set(isRegister ? 'register-smtp' : 'login');
    this.pendingRegisterSubmission.set(null);

    const typedEmail = (
      isRegister
        ? this.registerForm.controls.email.value
        : this.loginForm.controls.email.value
    ).trim();
    const typedName = isRegister
      ? this.registerForm.controls.fullName.value.trim()
      : '';
    if (typedEmail) {
      this.googleEmailControl.setValue(typedEmail);
    }
    if (typedName) {
      this.googleNameControl.setValue(typedName);
    }
    this.googleCodeControl.reset('');
    this.googleBanner.set(null);
    this.googleStep.set('email');
    this.showGoogleOverlay.set(true);
  }

  closeGoogleOverlay(): void {
    this.showGoogleOverlay.set(false);
    this.googleLoading.set(false);
    this.pendingRegisterSubmission.set(null);
  }

  closeOverlays(): void {
    this.closeRecoveryOverlay();
    this.closeGoogleOverlay();
    this.showBiometricOverlay.set(false);
  }

  openBiometricOverlay(): void {
    this.patternModalMode.set('login');
    this.showBiometricOverlay.set(true);
  }

  openRegisterPatternModal(): void {
    this.patternModalMode.set('register');
    this.showBiometricOverlay.set(true);
  }

  onPatternSaved(payload: PatternSavedPayload): void {
    this.pendingBiometricPattern.set(payload.pattern);
    this.registerForm.controls.biometricData.setValue(
      `Patrón configurado (${payload.dotsCount} puntos)`,
    );
  }

  onBiometricAuthenticated(payload: PatternAuthSuccessPayload): void {
    const result = this.authService.completeBiometricUserLogin(
      payload.user,
      payload.deviceName,
    );
    this.banner.set(result.banner);
    if (result.user) {
      this.sessionService.login(result.user);
      void this.router.navigateByUrl('/explorar', { replaceUrl: true });
    }
  }

  onBiometricFallbackToEmail(email: string): void {
    this.showBiometricOverlay.set(false);
    const normalized = email.trim();
    if (normalized) {
      this.loginForm.controls.email.setValue(normalized);
    }
    this.openGoogleOverlay();
  }

  resetGoogleStepToEmail(): void {
    this.googleCodeControl.reset('');
    this.googleBanner.set(null);
    this.googleStep.set('email');
  }

  async onRequestGoogleCode(): Promise<void> {
    if (this.googleEmailControl.invalid) {
      this.googleEmailControl.markAllAsTouched();
      return;
    }

    const purpose = this.googleOtpMode() === 'login' ? 'login' : 'register';
    this.googleLoading.set(true);
    const result = await this.authService.requestGoogleCode(
      this.googleEmailControl.value,
      this.googleNameControl.value,
      purpose,
    );
    this.googleLoading.set(false);
    this.googleBanner.set(result.banner);

    if (result.ok) {
      this.googleCodeControl.reset('');
      this.googleStep.set('code');
    }
  }

  async onVerifyGoogleCode(): Promise<void> {
    if (this.googleCodeControl.invalid) {
      this.googleCodeControl.markAllAsTouched();
      return;
    }

    const mode = this.googleOtpMode();
    const purpose = mode === 'login' ? 'login' : 'register';
    const pendingReg =
      mode === 'register-form' ? this.pendingRegisterSubmission() : null;

    this.googleLoading.set(true);
    const result = await this.authService.verifyGoogleCode(
      this.googleEmailControl.value,
      this.googleCodeControl.value,
      pendingReg?.fullName ?? this.googleNameControl.value,
      {
        purpose,
        password: pendingReg?.password,
        role: pendingReg?.role,
        googleSub: pendingReg?.googleSub,
      },
    );
    this.googleLoading.set(false);

    if (!result.ok) {
      this.googleBanner.set(result.banner);
      return;
    }

    if (purpose === 'register') {
      const pattern = this.pendingBiometricPattern();
      if (pattern && result.user?.id) {
        await this.authService.registerBiometricPattern(
          result.user.id,
          pattern,
        );
      }

      const registeredEmail = (
        result.user?.email ?? this.googleEmailControl.value
      )
        .trim()
        .toLowerCase();

      this.pendingBiometricPattern.set(null);
      this.pendingGoogleProfile.set(null);
      this.pendingRegisterSubmission.set(null);
      this.registerForm.reset({
        fullName: '',
        email: '',
        password: '',
        confirmPassword: '',
        biometricData: '',
        role: 'deportista',
      });
      this.registerBanner.set(null);
      this.closeGoogleOverlay();
      this.loginForm.controls.email.setValue(registeredEmail);
      this.loginForm.controls.password.reset('');
      this.activeTab.set('login');
      this.banner.set(result.banner);
      return;
    }

    this.closeGoogleOverlay();
    this.banner.set(result.banner);
    const user = this.authService.currentUser();
    if (user) {
      this.sessionService.login(user);
      void this.router.navigateByUrl('/explorar', { replaceUrl: true });
    }
  }

  async handleGoogleOAuthCredential(credential: string): Promise<void> {
    if (this.activeTab() === 'register') {
      const result =
        await this.authService.extractGoogleProfileForRegister(credential);
      this.registerBanner.set(result.banner);
      if (result.ok && result.profile) {
        this.registerForm.controls.fullName.setValue(result.profile.fullName);
        this.registerForm.controls.email.setValue(result.profile.email);
        this.pendingGoogleProfile.set({
          sub: result.profile.sub,
          email: result.profile.email.trim().toLowerCase(),
        });
        this.showValidationsDemo.set(false);
        this.showRequiredBanner.set(false);
      }
      return;
    }

    const result =
      await this.authService.authenticateWithGoogleOAuth(credential);
    this.banner.set(result.banner);
    const user = this.authService.currentUser();
    if (result.ok && user) {
      this.sessionService.login(user);
      void this.router.navigateByUrl('/explorar', { replaceUrl: true });
    }
  }

  openModal(kind: Exclude<AuthModalKind, null>): void {
    const preset = AUTH_MODAL_PRESETS[kind];
    this.modal.set({ ...preset, visible: true });
  }

  onModalVisibilityChange(visible: boolean): void {
    this.modal.update((state) => ({ ...state, visible }));
  }

  async onModalConfirm(): Promise<void> {
    const kind = this.modal().kind;
    this.closeModal();
    const typedEmail = this.loginForm.controls.email.value;

    if (kind === 'google') {
      const result = await this.authService.completeGoogleLogin(
        true,
        typedEmail,
      );
      this.banner.set(result.banner);
      const user = this.authService.currentUser();
      if (result.ok && user) {
        this.sessionService.login(user);
        void this.router.navigateByUrl('/explorar', { replaceUrl: true });
      }
    } else if (kind === 'biometric') {
      const result = await this.authService.handleBiometricAttempt(
        true,
        typedEmail,
      );
      this.banner.set(result.banner);
      const user = this.authService.currentUser();
      if (result.ok && user) {
        this.sessionService.login(user);
        void this.router.navigateByUrl('/explorar', { replaceUrl: true });
      }
    } else if (kind === 'recovery') {
      this.banner.set(this.authService.requestPasswordRecovery().banner);
    }
  }

  async onModalCancel(): Promise<void> {
    const kind = this.modal().kind;
    this.closeModal();
    const typedEmail = this.loginForm.controls.email.value;

    if (kind === 'google') {
      const result = await this.authService.completeGoogleLogin(false);
      this.banner.set(result.banner);
    } else if (kind === 'biometric') {
      const result = await this.authService.handleBiometricAttempt(
        false,
        typedEmail,
      );
      this.banner.set(result.banner);
    }
  }

  dismissBanner(): void {
    this.banner.set(null);
  }

  private closeModal(): void {
    this.modal.update((state) => ({ ...state, visible: false }));
  }
}
