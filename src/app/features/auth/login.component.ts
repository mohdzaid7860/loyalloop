import { CommonModule } from '@angular/common';
import { Component } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterModule } from '@angular/router';
import { LucideAngularModule } from 'lucide-angular';
import { AuthService } from '../../core/services/auth.service';
import { SupabaseService } from '../../core/services/supabase.service';
import { ToastService } from '../../core/services/toast.service';
import { AuthLayoutComponent } from './auth-layout.component';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterModule, LucideAngularModule, AuthLayoutComponent],
  template: `
    <app-auth-layout
      heading="Welcome back"
      subheading="Sign in to manage your loyalty program, customers, or staff scanner."
    >
      <div *ngIf="setupRequired" class="mb-5 rounded-2xl bg-amber-50 border border-amber-200 p-4 text-xs text-amber-900 space-y-1">
        <p class="font-bold flex items-center gap-1.5">
          <lucide-icon name="alert-triangle" class="h-4 w-4 text-amber-600"></lucide-icon>
          <span>Supabase credentials required</span>
        </p>
        <p>Add your Project URL and anon key to <code class="font-mono bg-amber-100 px-1 rounded">src/environments/environment.ts</code> to activate live authentication.</p>
      </div>

      <form [formGroup]="form" (ngSubmit)="submit()" class="space-y-4">
        <div>
          <label class="ll-label" for="login-email">Email address</label>
          <input
            id="login-email"
            type="email"
            formControlName="email"
            placeholder="owner@yoursalon.com"
            class="ll-input"
            [class.ll-input-error]="submitted && form.controls.email.invalid"
          />
          <p *ngIf="submitted && form.controls.email.invalid" class="mt-1 text-xs text-rose-600">
            Please enter a valid email address.
          </p>
        </div>

        <div>
          <div class="flex items-center justify-between mb-1.5">
            <label class="text-xs font-semibold uppercase tracking-wider text-slate-500" for="login-password">Password</label>
            <a routerLink="/auth/forgot-password" class="text-xs font-semibold text-brand-indigo hover:underline">
              Forgot password?
            </a>
          </div>
          <div class="relative">
            <input
              id="login-password"
              [type]="showPassword ? 'text' : 'password'"
              formControlName="password"
              placeholder="Enter your password"
              class="ll-input pr-10"
              [class.ll-input-error]="submitted && form.controls.password.invalid"
            />
            <button
              type="button"
              (click)="showPassword = !showPassword"
              class="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
              aria-label="Toggle password visibility"
            >
              <lucide-icon [name]="showPassword ? 'eye-off' : 'eye'" class="h-4 w-4"></lucide-icon>
            </button>
          </div>
        </div>

        <div *ngIf="errorMessage" class="rounded-xl bg-rose-50 border border-rose-200 px-3.5 py-2.5 text-xs text-rose-700 font-medium">
          {{ errorMessage }}
        </div>

        <button type="submit" [disabled]="loading" class="ll-btn-primary w-full py-3 text-sm">
          <lucide-icon *ngIf="loading" name="refresh-cw" class="h-4 w-4 animate-spin"></lucide-icon>
          <span>{{ loading ? 'Signing in...' : 'Sign In' }}</span>
        </button>
      </form>

      <p class="mt-6 text-center text-sm text-slate-600">
        New salon owner?
        <a routerLink="/auth/register" class="font-semibold text-brand-indigo hover:underline">Create a free account</a>
      </p>
    </app-auth-layout>
  `
})
export class LoginComponent {
  submitted = false;
  loading = false;
  showPassword = false;
  errorMessage = '';
  setupRequired = false;

  form = this.fb.nonNullable.group({
    email: ['', [Validators.required, Validators.email]],
    password: ['', [Validators.required, Validators.minLength(6)]]
  });

  constructor(
    private readonly fb: FormBuilder,
    private readonly auth: AuthService,
    private readonly supabase: SupabaseService,
    private readonly toast: ToastService,
    private readonly router: Router,
    route: ActivatedRoute
  ) {
    this.setupRequired = !this.supabase.isConfigured || route.snapshot.queryParams['reason'] === 'setup_required';
  }

  async submit(): Promise<void> {
    this.submitted = true;
    this.errorMessage = '';
    if (this.form.invalid) {
      return;
    }

    this.loading = true;
    const { email, password } = this.form.getRawValue();
    const res = await this.auth.signIn(email, password);
    this.loading = false;

    if (res.error) {
      this.errorMessage = res.error;
      return;
    }

    this.toast.success('Signed in', `Welcome back, ${res.data?.full_name || 'to LoyalLoop'}!`);
    await this.router.navigateByUrl(this.auth.getDefaultRouteForRole());
  }
}
