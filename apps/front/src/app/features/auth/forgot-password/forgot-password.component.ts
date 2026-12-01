import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../../../core/services/auth.service';
import { ToastService } from '../../../core/services/toast.service';
import { IconComponent } from '../../../shared/components/icon/icon.component';
import { ToastComponent } from '../../../shared/components/toast/toast.component';
import {
  alphanumericPasswordValidator,
  passwordMatchValidator,
  strictEmailValidator,
} from '../../../shared/utils/validators';

@Component({
  selector: 'app-forgot-password',
  standalone: true,
  imports: [ReactiveFormsModule, RouterLink, IconComponent, ToastComponent],
  templateUrl: './forgot-password.component.html',
  styleUrl: './forgot-password.component.css',
})
export class ForgotPasswordComponent {
  private readonly fb = inject(FormBuilder);
  private readonly authService = inject(AuthService);
  private readonly toastService = inject(ToastService);
  private readonly router = inject(Router);

  protected readonly linkSent = signal(false);
  protected readonly passwordUpdated = signal(false);
  protected readonly step1Submitted = signal(false);
  protected readonly step2Submitted = signal(false);
  protected readonly showPassword = signal(false);
  protected readonly showConfirm = signal(false);

  protected readonly requestForm = this.fb.nonNullable.group({
    email: ['', [Validators.required, strictEmailValidator()]],
  });

  protected readonly resetForm = this.fb.nonNullable.group(
    {
      newPassword: ['', [Validators.required, alphanumericPasswordValidator()]],
      confirmPassword: ['', [Validators.required]],
    },
    { validators: passwordMatchValidator('newPassword', 'confirmPassword') },
  );

  protected sendResetLink(): void {
    this.step1Submitted.set(true);
    if (this.requestForm.invalid) {
      this.requestForm.markAllAsTouched();
      return;
    }
    this.linkSent.set(true);
  }

  protected saveNewPassword(): void {
    this.step2Submitted.set(true);
    if (!this.linkSent()) {
      this.toastService.show(
        'Primero solicita el enlace de recuperación.',
        'warning',
      );
      return;
    }
    if (this.resetForm.invalid) {
      this.resetForm.markAllAsTouched();
      return;
    }

    const email = this.requestForm.controls.email.value;
    const { newPassword } = this.resetForm.getRawValue();
    this.authService.resetPassword(email, newPassword);
    this.passwordUpdated.set(true);
    this.toastService.show('Contraseña actualizada', 'success');
  }

  protected returnToLogin(): void {
    this.router.navigate(['/auth']);
  }

  protected showEmailError(): boolean {
    const ctrl = this.requestForm.controls.email;
    return ctrl.invalid && (ctrl.touched || this.step1Submitted());
  }

  protected showResetError(field: 'newPassword' | 'confirmPassword'): boolean {
    const ctrl = this.resetForm.controls[field];
    return ctrl.invalid && (ctrl.touched || this.step2Submitted());
  }
}
