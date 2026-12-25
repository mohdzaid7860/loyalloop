import { CommonModule } from '@angular/common';
import { Component } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterModule } from '@angular/router';
import { LucideAngularModule } from 'lucide-angular';
import { AuthService } from '../../core/services/auth.service';
import { AuthLayoutComponent } from './auth-layout.component';

@Component({
  selector: 'app-forgot-password',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterModule, LucideAngularModule, AuthLayoutComponent],
  template: `
    <app-auth-layout
      heading="Reset your password"
      subheading="Enter your email address and we'll send you a secure reset link."
    >
      <div *ngIf="sent" class="rounded-2xl bg-emerald-50 border border-emerald-200 p-6 text-center space-y-2">
        <lucide-icon name="check-circle-2" class="h-8 w-8 text-emerald-600 mx-auto"></lucide-icon>
        <p class="font-bold text-emerald-900">Reset email sent</p>
        <p class="text-xs text-emerald-800">If an account exists for that email, check your inbox for instructions.</p>
        <a routerLink="/auth/login" class="inline-flex ll-btn-secondary text-xs mt-3">Back to Sign In</a>
      </div>

      <form *ngIf="!sent" [formGroup]="form" (ngSubmit)="submit()" class="space-y-4">
        <div>
          <label class="ll-label" for="fp-email">Email address</label>
          <input id="fp-email" type="email" formControlName="email" placeholder="owner@yoursalon.com" class="ll-input" />
        </div>

        <div *ngIf="errorMessage" class="rounded-xl bg-rose-50 border border-rose-200 px-3.5 py-2.5 text-xs text-rose-700">
          {{ errorMessage }}
        </div>

        <button type="submit" [disabled]="loading || form.invalid" class="ll-btn-primary w-full py-3">
          <span>{{ loading ? 'Sending...' : 'Send Reset Link' }}</span>
        </button>

        <p class="text-center text-sm">
          <a routerLink="/auth/login" class="font-semibold text-slate-500 hover:text-brand-indigo">Back to login</a>
        </p>
      </form>
    </app-auth-layout>
  `
})
export class ForgotPasswordComponent {
  loading = false;
  sent = false;
  errorMessage = '';

  form = this.fb.nonNullable.group({
    email: ['', [Validators.required, Validators.email]]
  });

  constructor(private readonly fb: FormBuilder, private readonly auth: AuthService) {}

  async submit(): Promise<void> {
    if (this.form.invalid) return;
    this.loading = true;
    this.errorMessage = '';
    const res = await this.auth.sendPasswordReset(this.form.controls.email.value);
    this.loading = false;
    if (res.error) {
      this.errorMessage = res.error;
      return;
    }
    this.sent = true;
  }
}
