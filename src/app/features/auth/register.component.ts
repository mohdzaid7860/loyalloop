import { CommonModule } from '@angular/common';
import { Component } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterModule } from '@angular/router';
import { LucideAngularModule } from 'lucide-angular';
import { AuthService } from '../../core/services/auth.service';
import { SupabaseService } from '../../core/services/supabase.service';
import { ToastService } from '../../core/services/toast.service';
import { mobileValidator, passwordMatchValidator } from '../../core/utils/validators';
import { AuthLayoutComponent } from './auth-layout.component';

@Component({
  selector: 'app-register',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterModule, LucideAngularModule, AuthLayoutComponent],
  template: `
    <app-auth-layout
      heading="Create your salon account"
      subheading="Launch your branded digital loyalty program in under 5 minutes."
    >
      <div *ngIf="!supabase.isConfigured" class="mb-5 rounded-2xl bg-amber-50 border border-amber-200 p-4 text-xs text-amber-900">
        <strong>Setup note:</strong> Connect your Supabase credentials in <code class="font-mono bg-amber-100 px-1 rounded">src/environments/environment.ts</code> to register live accounts.
      </div>

      <div *ngIf="confirmationSent" class="rounded-2xl bg-emerald-50 border border-emerald-200 p-6 text-center space-y-3">
        <div class="h-12 w-12 rounded-2xl bg-emerald-100 text-emerald-600 flex items-center justify-center mx-auto">
          <lucide-icon name="mail" class="h-6 w-6"></lucide-icon>
        </div>
        <h3 class="font-bold text-emerald-900">Check your inbox</h3>
        <p class="text-xs text-emerald-800 leading-relaxed">
          We sent a verification link to <strong>{{ form.controls.email.value }}</strong>. Confirm your email to start onboarding your salon.
        </p>
        <a routerLink="/auth/login" class="inline-flex ll-btn-primary text-xs mt-2">Go to Sign In</a>
      </div>

      <form *ngIf="!confirmationSent" [formGroup]="form" (ngSubmit)="submit()" class="space-y-4">
        <div>
          <label class="ll-label" for="reg-name">Full name</label>
          <input
            id="reg-name"
            type="text"
            formControlName="fullName"
            placeholder="Alex Rivera"
            class="ll-input"
            [class.ll-input-error]="submitted && form.controls.fullName.invalid"
          />
          <p *ngIf="submitted && form.controls.fullName.invalid" class="mt-1 text-xs text-rose-600">
            Please enter your full name.
          </p>
        </div>

        <div class="grid sm:grid-cols-2 gap-4">
          <div>
            <label class="ll-label" for="reg-email">Work email</label>
            <input
              id="reg-email"
              type="email"
              formControlName="email"
              placeholder="alex@salon.com"
              class="ll-input"
              [class.ll-input-error]="submitted && form.controls.email.invalid"
            />
          </div>
          <div>
            <label class="ll-label" for="reg-phone">Phone number</label>
            <input
              id="reg-phone"
              type="tel"
              formControlName="phone"
              placeholder="+1 555 010 2938"
              class="ll-input"
              [class.ll-input-error]="submitted && form.controls.phone.invalid"
            />
          </div>
        </div>

        <div>
          <label class="ll-label" for="reg-password">Password</label>
          <input
            id="reg-password"
            type="password"
            formControlName="password"
            placeholder="At least 8 characters"
            class="ll-input"
            [class.ll-input-error]="submitted && form.controls.password.invalid"
          />
        </div>

        <div>
          <label class="ll-label" for="reg-confirm">Confirm password</label>
          <input
            id="reg-confirm"
            type="password"
            formControlName="confirmPassword"
            placeholder="Re-enter your password"
            class="ll-input"
            [class.ll-input-error]="submitted && (form.controls.confirmPassword.invalid || form.hasError('passwordMismatch'))"
          />
          <p *ngIf="submitted && form.hasError('passwordMismatch')" class="mt-1 text-xs text-rose-600">
            Passwords do not match.
          </p>
        </div>

        <div *ngIf="errorMessage" class="rounded-xl bg-rose-50 border border-rose-200 px-3.5 py-2.5 text-xs text-rose-700 font-medium">
          {{ errorMessage }}
        </div>

        <button type="submit" [disabled]="loading" class="ll-btn-primary w-full py-3">
          <lucide-icon *ngIf="loading" name="refresh-cw" class="h-4 w-4 animate-spin"></lucide-icon>
          <span>{{ loading ? 'Creating account...' : 'Create Account & Start Setup' }}</span>
        </button>
      </form>

      <p class="mt-6 text-center text-sm text-slate-600">
        Already have an account?
        <a routerLink="/auth/login" class="font-semibold text-brand-indigo hover:underline">Sign in</a>
      </p>
    </app-auth-layout>
  `
})
export class RegisterComponent {
  submitted = false;
  loading = false;
  confirmationSent = false;
  errorMessage = '';

  form = this.fb.nonNullable.group(
    {
      fullName: ['', [Validators.required, Validators.minLength(2)]],
      email: ['', [Validators.required, Validators.email]],
      phone: ['', [Validators.required, mobileValidator()]],
      password: ['', [Validators.required, Validators.minLength(8)]],
      confirmPassword: ['', [Validators.required]]
    },
    { validators: [passwordMatchValidator('password', 'confirmPassword')] }
  );

  constructor(
    private readonly fb: FormBuilder,
    private readonly auth: AuthService,
    readonly supabase: SupabaseService,
    private readonly toast: ToastService,
    private readonly router: Router
  ) {}

  async submit(): Promise<void> {
    this.submitted = true;
    this.errorMessage = '';
    if (this.form.invalid) {
      return;
    }

    this.loading = true;
    const raw = this.form.getRawValue();
    const res = await this.auth.signUpOwner({
      email: raw.email,
      password: raw.password,
      fullName: raw.fullName,
      phone: raw.phone
    });
    this.loading = false;

    if (res.error) {
      this.errorMessage = res.error;
      return;
    }

    if (res.data?.needsEmailConfirmation) {
      this.confirmationSent = true;
      return;
    }

    this.toast.success('Account created!', 'Let us set up your salon loyalty program.');
    await this.router.navigateByUrl('/onboarding');
  }
}
