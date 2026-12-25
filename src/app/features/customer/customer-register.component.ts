import { CommonModule } from '@angular/common';
import { Component, OnInit } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterModule } from '@angular/router';
import { LucideAngularModule } from 'lucide-angular';
import { RegistrationBusinessInfo } from '../../core/models/domain.models';
import { LoyaltyService } from '../../core/services/loyalty.service';
import { SupabaseService } from '../../core/services/supabase.service';
import { ToastService } from '../../core/services/toast.service';
import { getInitials } from '../../core/utils/formatters';
import { mobileValidator } from '../../core/utils/validators';
import { BrandLogoComponent } from '../../shared/components/brand-logo.component';
import { SkeletonComponent } from '../../shared/components/skeleton.component';

@Component({
  selector: 'app-customer-register',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterModule, LucideAngularModule, BrandLogoComponent, SkeletonComponent],
  template: `
    <div class="min-h-screen ll-mesh-bg flex flex-col items-center justify-center p-4 sm:p-6">
      <div class="w-full max-w-md space-y-6">
        <div class="flex justify-center">
          <app-brand-logo size="sm"></app-brand-logo>
        </div>

        <app-skeleton *ngIf="loading" variant="card"></app-skeleton>

        <!-- Invalid QR / Unconfigured State -->
        <div *ngIf="!loading && !bizInfo" class="ll-card p-8 text-center space-y-4">
          <div class="h-14 w-14 rounded-2xl bg-rose-50 text-rose-600 flex items-center justify-center mx-auto">
            <lucide-icon name="alert-triangle" class="h-7 w-7"></lucide-icon>
          </div>
          <h1 class="text-xl font-bold text-brand-navy">QR Code Unavailable</h1>
          <p class="text-sm text-slate-500">
            {{ errorMessage || 'This registration QR code is invalid or expired. Please ask the salon reception for a fresh code.' }}
          </p>
          <a routerLink="/" class="inline-flex ll-btn-secondary text-sm">Back to LoyalLoop</a>
        </div>

        <!-- Business Branded Registration Form -->
        <div *ngIf="!loading && bizInfo" class="ll-card overflow-hidden">
          <div class="bg-gradient-to-br from-brand-indigo via-brand-violet to-brand-cyan p-7 text-center text-white">
            <div class="h-16 w-16 rounded-2xl bg-white/20 backdrop-blur-md ring-2 ring-white/30 mx-auto overflow-hidden flex items-center justify-center mb-3">
              <img *ngIf="bizInfo.logo_url" [src]="bizInfo.logo_url" [alt]="bizInfo.business_name" class="h-full w-full object-cover" />
              <span *ngIf="!bizInfo.logo_url" class="text-xl font-extrabold font-display">{{ initials }}</span>
            </div>
            <h1 class="text-2xl font-extrabold font-display">{{ bizInfo.business_name }}</h1>
            <p class="text-xs text-indigo-100 mt-1">{{ bizInfo.program_name }}</p>
            <div class="mt-3 inline-flex items-center gap-1.5 rounded-full bg-white/20 px-3 py-1 text-xs font-semibold">
              <lucide-icon name="gift" class="h-3.5 w-3.5"></lucide-icon>
              <span>{{ bizInfo.required_stamps }} visits = {{ bizInfo.reward_title }}</span>
            </div>
          </div>

          <form [formGroup]="form" (ngSubmit)="submit()" class="p-6 space-y-4">
            <p class="text-xs text-center text-slate-500">
              Join in 10 seconds to get your digital loyalty card—no password or app download required!
            </p>

            <div>
              <label class="ll-label" for="cust-name">Full name</label>
              <input
                id="cust-name"
                type="text"
                formControlName="fullName"
                placeholder="Your full name"
                class="ll-input"
                [class.ll-input-error]="submitted && form.controls.fullName.invalid"
              />
            </div>

            <div>
              <label class="ll-label" for="cust-mobile">Mobile number</label>
              <input
                id="cust-mobile"
                type="tel"
                formControlName="mobile"
                placeholder="+1 555 123 4567"
                class="ll-input"
                [class.ll-input-error]="submitted && form.controls.mobile.invalid"
              />
              <p class="text-[11px] text-slate-400 mt-1">Already joined? Enter your number to retrieve your existing card.</p>
            </div>

            <div>
              <label class="ll-label" for="cust-email">Email (optional)</label>
              <input id="cust-email" type="email" formControlName="email" placeholder="you@example.com" class="ll-input" />
            </div>

            <label class="flex items-start gap-2.5 text-xs text-slate-600 cursor-pointer pt-1">
              <input type="checkbox" formControlName="marketingConsent" class="mt-0.5 rounded border-slate-300 text-brand-indigo focus:ring-brand-indigo" />
              <span>I agree to receive relevant updates about my stamps and unlocked rewards.</span>
            </label>

            <div *ngIf="submitError" class="rounded-xl bg-rose-50 border border-rose-200 px-3.5 py-2.5 text-xs text-rose-700 font-medium">
              {{ submitError }}
            </div>

            <button type="submit" [disabled]="submitting" class="ll-btn-primary w-full py-3.5 text-sm">
              <lucide-icon *ngIf="submitting" name="refresh-cw" class="h-4 w-4 animate-spin"></lucide-icon>
              <span>{{ submitting ? 'Creating Your Card...' : 'Get My Digital Loyalty Card' }}</span>
            </button>
          </form>
        </div>

        <p class="text-center text-[11px] text-slate-400">
          Powered by LoyalLoop • Secure &amp; private
        </p>
      </div>
    </div>
  `
})
export class CustomerRegisterComponent implements OnInit {
  loading = true;
  submitting = false;
  submitted = false;
  token = '';
  errorMessage = '';
  submitError = '';
  bizInfo: RegistrationBusinessInfo | null = null;

  form = this.fb.nonNullable.group({
    fullName: ['', [Validators.required, Validators.minLength(2)]],
    mobile: ['', [Validators.required, mobileValidator()]],
    email: ['', [Validators.email]],
    marketingConsent: [true]
  });

  constructor(
    private readonly fb: FormBuilder,
    private readonly route: ActivatedRoute,
    private readonly router: Router,
    private readonly loyalty: LoyaltyService,
    private readonly supabase: SupabaseService,
    private readonly toast: ToastService
  ) {}

  get initials(): string {
    return getInitials(this.bizInfo?.business_name);
  }

  async ngOnInit(): Promise<void> {
    this.token = this.route.snapshot.paramMap.get('token') ?? '';
    if (!this.supabase.isConfigured) {
      this.errorMessage = 'Supabase credentials are not configured yet. Connect your project to enable live QR registration.';
      this.loading = false;
      return;
    }
    if (!this.token) {
      this.loading = false;
      return;
    }
    const res = await this.loyalty.getRegistrationBusinessByToken(this.token);
    if (res.error) {
      this.errorMessage = res.error;
    } else {
      this.bizInfo = res.data;
    }
    this.loading = false;
  }

  async submit(): Promise<void> {
    this.submitted = true;
    this.submitError = '';
    if (this.form.invalid || !this.token) return;

    this.submitting = true;
    const v = this.form.getRawValue();
    const res = await this.loyalty.registerCustomerByQr({
      businessQrToken: this.token,
      fullName: v.fullName,
      mobile: v.mobile,
      email: v.email || undefined,
      marketingConsent: v.marketingConsent
    });
    this.submitting = false;

    if (res.error || !res.data) {
      this.submitError = res.error || 'Registration failed.';
      return;
    }

    if (res.data.already_registered) {
      this.toast.info('Welcome back!', 'We opened your existing digital loyalty card.');
    } else {
      this.toast.success('Card created!', 'Bookmark this page so you always have your loyalty card handy.');
    }
    await this.router.navigate(['/card', res.data.card_token]);
  }
}
