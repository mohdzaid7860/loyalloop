import { CommonModule } from '@angular/common';
import { Component } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterModule } from '@angular/router';
import { AuthService } from '../../core/services/auth.service';
import { ToastService } from '../../core/services/toast.service';
import { passwordMatchValidator } from '../../core/utils/validators';
import { AuthLayoutComponent } from './auth-layout.component';

@Component({
  selector: 'app-reset-password',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterModule, AuthLayoutComponent],
  template: `
    <app-auth-layout
      heading="Choose a new password"
      subheading="Make sure your new password is at least 8 characters long."
    >
      <form [formGroup]="form" (ngSubmit)="submit()" class="space-y-4">
        <div>
          <label class="ll-label" for="rp-password">New password</label>
          <input id="rp-password" type="password" formControlName="password" class="ll-input" placeholder="Minimum 8 characters" />
        </div>
        <div>
          <label class="ll-label" for="rp-confirm">Confirm new password</label>
          <input id="rp-confirm" type="password" formControlName="confirmPassword" class="ll-input" placeholder="Re-enter password" />
          <p *ngIf="form.hasError('passwordMismatch') && form.touched" class="mt-1 text-xs text-rose-600">
            Passwords do not match.
          </p>
        </div>

        <div *ngIf="errorMessage" class="rounded-xl bg-rose-50 border border-rose-200 px-3.5 py-2.5 text-xs text-rose-700">
          {{ errorMessage }}
        </div>

        <button type="submit" [disabled]="loading || form.invalid" class="ll-btn-primary w-full py-3">
          {{ loading ? 'Updating...' : 'Update Password' }}
        </button>
      </form>
    </app-auth-layout>
  `
})
export class ResetPasswordComponent {
  loading = false;
  errorMessage = '';

  form = this.fb.nonNullable.group(
    {
      password: ['', [Validators.required, Validators.minLength(8)]],
      confirmPassword: ['', [Validators.required]]
    },
    { validators: [passwordMatchValidator('password', 'confirmPassword')] }
  );

  constructor(
    private readonly fb: FormBuilder,
    private readonly auth: AuthService,
    private readonly toast: ToastService,
    private readonly router: Router
  ) {}

  async submit(): Promise<void> {
    if (this.form.invalid) return;
    this.loading = true;
    this.errorMessage = '';
    const res = await this.auth.updatePassword(this.form.controls.password.value);
    this.loading = false;
    if (res.error) {
      this.errorMessage = res.error;
      return;
    }
    this.toast.success('Password updated', 'You can now continue to your dashboard.');
    await this.router.navigateByUrl(this.auth.getDefaultRouteForRole());
  }
}
