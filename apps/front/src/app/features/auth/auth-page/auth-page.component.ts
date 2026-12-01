import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { AuthService } from '../../../core/services/auth.service';
import { ToastService } from '../../../core/services/toast.service';
import { IconComponent } from '../../../shared/components/icon/icon.component';
import { ModalComponent } from '../../../shared/components/modal/modal.component';
import { ToastComponent } from '../../../shared/components/toast/toast.component';
import {
  alphanumericPasswordValidator,
  fullNameValidator,
  passwordMatchValidator,
  strictEmailValidator,
} from '../../../shared/utils/validators';

@Component({
  selector: 'app-auth-page',
  standalone: true,
  imports: [
    ReactiveFormsModule,
    RouterLink,
    IconComponent,
    ModalComponent,
    ToastComponent,
  ],
  templateUrl: './auth-page.component.html',
  styleUrl: './auth-page.component.css',
})
export class AuthPageComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly authService = inject(AuthService);
  private readonly toastService = inject(ToastService);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);

  protected readonly activeTab = signal<'login' | 'register'>('login');
  protected readonly showLoginPassword = signal(false);
  protected readonly showRegPassword = signal(false);
  protected readonly showRegConfirm = signal(false);
  protected readonly loginSubmitted = signal(false);
  protected readonly registerSubmitted = signal(false);
  protected readonly authError = signal<string | null>(null);
  protected readonly registerError = signal<string | null>(null);
  protected readonly googleModalOpen = signal(false);
  protected readonly biometricModalOpen = signal(false);
  protected readonly biometricAttempts = signal(0);
  protected readonly biometricError = signal<string | null>(null);

  protected readonly canUseBiometrics = this.authService.canUseBiometrics;
  protected readonly failedAttempts = this.authService.failedAttempts;
  protected readonly isLockedOut = computed(
    () => this.authService.getLockoutRemainingMinutes() > 0,
  );

  protected readonly loginForm = this.fb.nonNullable.group({
    email: ['', [Validators.required, strictEmailValidator()]],
    password: ['', [Validators.required]],
  });

  protected readonly registerForm = this.fb.nonNullable.group(
    {
      fullName: ['', [Validators.required, fullNameValidator()]],
      email: ['', [Validators.required, strictEmailValidator()]],
      password: ['', [Validators.required, alphanumericPasswordValidator()]],
      confirmPassword: ['', [Validators.required]],
    },
    { validators: passwordMatchValidator('password', 'confirmPassword') },
  );

  ngOnInit(): void {
    const tab = this.route.snapshot.queryParamMap.get('tab');
    if (tab === 'register') {
      this.activeTab.set('register');
    }
  }

  protected switchTab(tab: 'login' | 'register'): void {
    this.activeTab.set(tab);
    this.authError.set(null);
    this.registerError.set(null);
  }

  protected onLoginSubmit(): void {
    this.loginSubmitted.set(true);
    this.authError.set(null);

    if (this.loginForm.invalid) {
      this.loginForm.markAllAsTouched();
      return;
    }

    const { email, password } = this.loginForm.getRawValue();
    const result = this.authService.login(email, password);
    if (!result.ok) {
      this.authError.set(result.message);
      return;
    }

    this.toastService.show('¡Bienvenido de nuevo a CanchApp!', 'success');
    this.router.navigate(['/home']);
  }

  protected onRegisterSubmit(): void {
    this.registerSubmitted.set(true);
    this.registerError.set(null);

    if (this.registerForm.invalid) {
      this.registerForm.markAllAsTouched();
      return;
    }

    const { fullName, email, password } = this.registerForm.getRawValue();
    const result = this.authService.register(fullName, email, password);
    if (!result.ok) {
      this.registerError.set(result.message);
      return;
    }

    this.toastService.show(result.message, 'success');
    this.router.navigate(['/home']);
  }

  protected openGoogleModal(): void {
    this.authError.set(null);
    this.googleModalOpen.set(true);
  }

  protected authorizeGoogleAccount(fullName: string, email: string): void {
    this.googleModalOpen.set(false);
    this.authService.loginWithGoogle(fullName, email);
    this.toastService.show('Ingreso con Google completado', 'success');
    this.router.navigate(['/home']);
  }

  protected cancelGoogleAuth(): void {
    this.googleModalOpen.set(false);
    this.authError.set('No se completó el ingreso con Google');
  }

  protected openBiometricModal(): void {
    this.authError.set(null);
    this.biometricAttempts.set(0);
    this.biometricError.set(null);
    this.biometricModalOpen.set(true);
  }

  protected simulateBiometricSuccess(): void {
    const result = this.authService.loginWithBiometrics();
    this.biometricModalOpen.set(false);
    if (result.ok) {
      this.toastService.show('Perfil autenticado con biometría', 'success');
      this.router.navigate(['/profile']);
    } else {
      this.authError.set(result.message);
    }
  }

  protected simulateBiometricFailure(): void {
    const next = this.biometricAttempts() + 1;
    this.biometricAttempts.set(next);
    if (next >= 3) {
      this.biometricModalOpen.set(false);
      this.authError.set(
        'No se pudo reconocer la huella tras 3 intentos. Ingresa con tu correo y contraseña.',
      );
      return;
    }
    this.biometricError.set(
      `Huella no reconocida (intento ${next} de 3). Intenta nuevamente.`,
    );
  }

  protected exploreAsGuest(): void {
    this.authService.enterAsGuest();
    this.router.navigate(['/explore']);
  }

  protected fillDemoCredentials(role: 'deportista' | 'admin'): void {
    this.activeTab.set('login');
    this.authError.set(null);
    if (role === 'admin') {
      this.loginForm.setValue({
        email: 'admin@canchapp.co',
        password: 'Admin1234',
      });
    } else {
      this.loginForm.setValue({
        email: 'cristian.calderon@ibero.edu.co',
        password: 'CanchApp123',
      });
    }
  }

  protected showLoginError(field: 'email' | 'password'): boolean {
    const ctrl = this.loginForm.controls[field];
    return ctrl.invalid && (ctrl.touched || this.loginSubmitted());
  }

  protected showRegError(
    field: 'fullName' | 'email' | 'password' | 'confirmPassword',
  ): boolean {
    const ctrl = this.registerForm.controls[field];
    return ctrl.invalid && (ctrl.touched || this.registerSubmitted());
  }
}
