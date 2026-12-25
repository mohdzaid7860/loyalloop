import { CommonModule } from '@angular/common';
import { Component } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterModule } from '@angular/router';
import { LucideAngularModule } from 'lucide-angular';
import { CARD_THEMES, CardTheme } from '../../core/models/domain.models';
import { AuthService } from '../../core/services/auth.service';
import { BusinessService } from '../../core/services/business.service';
import { ToastService } from '../../core/services/toast.service';
import { buildAppUrl } from '../../core/utils/app-url';
import { hexColorValidator, mobileValidator } from '../../core/utils/validators';
import { BrandLogoComponent } from '../../shared/components/brand-logo.component';
import { LoyaltyCardPreviewComponent } from '../../shared/components/loyalty-card-preview.component';
import { QrDisplayComponent } from '../../shared/components/qr-display.component';

@Component({
  selector: 'app-onboarding',
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    RouterModule,
    LucideAngularModule,
    BrandLogoComponent,
    LoyaltyCardPreviewComponent,
    QrDisplayComponent
  ],
  template: `
    <div class="min-h-screen ll-mesh-bg py-8 px-4 sm:px-6">
      <div class="max-w-5xl mx-auto">
        <!-- Top Bar -->
        <div class="flex flex-wrap items-center justify-between gap-3 mb-8">
          <a routerLink="/">
            <app-brand-logo size="md"></app-brand-logo>
          </a>
          <div class="flex items-center gap-3">
            <span class="hidden sm:inline-flex items-center gap-2 rounded-full bg-emerald-50 border border-emerald-200 px-3 py-1 text-xs font-semibold text-emerald-900">
              <span class="h-2 w-2 rounded-full bg-emerald-500 animate-pulse"></span>
              <span>{{ auth.profile?.full_name || auth.user?.email }}</span>
            </span>
            <span class="text-xs font-semibold text-slate-500">Step {{ step }} of 5</span>
            <button type="button" (click)="logout()" class="ll-btn-secondary text-xs px-3 py-1.5">
              <lucide-icon name="log-out" class="h-3.5 w-3.5"></lucide-icon>
              <span>Log out</span>
            </button>
          </div>
        </div>

        <!-- Stepper -->
        <div class="grid grid-cols-5 gap-2 mb-8">
          <div *ngFor="let label of stepLabels; let idx = index" class="space-y-2">
            <div
              class="h-1.5 rounded-full transition-all duration-300"
              [ngClass]="idx + 1 <= step ? 'bg-gradient-to-r from-brand-indigo to-brand-cyan' : 'bg-slate-200'"
            ></div>
            <p class="text-[11px] font-semibold hidden sm:block truncate" [ngClass]="idx + 1 === step ? 'text-brand-indigo' : 'text-slate-400'">
              {{ idx + 1 }}. {{ label }}
            </p>
          </div>
        </div>

        <div class="grid lg:grid-cols-12 gap-8 items-start">
          <!-- Main Wizard Card -->
          <div class="lg:col-span-7 ll-card p-6 sm:p-8">
            <!-- Step 1: Business Details -->
            <div *ngIf="step === 1" [formGroup]="businessForm" class="space-y-4">
              <div>
                <h2 class="text-2xl font-extrabold font-display text-brand-navy">Tell us about your salon</h2>
                <p class="text-sm text-slate-500 mt-1">These details appear on your customer digital loyalty card and counter QR poster.</p>
              </div>

              <div class="grid sm:grid-cols-2 gap-4 pt-2">
                <div>
                  <label class="ll-label">Business name</label>
                  <input formControlName="name" class="ll-input" placeholder="Crown & Blade Studio" />
                </div>
                <div>
                  <label class="ll-label">Category</label>
                  <select formControlName="category" class="ll-input">
                    <option value="Barbershop">Barbershop</option>
                    <option value="Hair Salon">Hair Salon</option>
                    <option value="Unisex Studio">Unisex Studio</option>
                    <option value="Men's Grooming">Men's Grooming</option>
                    <option value="Beauty & Spa">Beauty &amp; Spa</option>
                  </select>
                </div>
              </div>

              <div class="grid sm:grid-cols-2 gap-4">
                <div>
                  <label class="ll-label">Owner name</label>
                  <input formControlName="ownerName" class="ll-input" placeholder="Alex Rivera" />
                </div>
                <div>
                  <label class="ll-label">Phone number</label>
                  <input formControlName="phone" class="ll-input" placeholder="+1 555 234 5678" />
                </div>
              </div>

              <div>
                <label class="ll-label">Business email</label>
                <input formControlName="email" type="email" class="ll-input" placeholder="hello@crownblade.com" />
              </div>

              <div>
                <label class="ll-label">Address</label>
                <input formControlName="address" class="ll-input" placeholder="245 Main Street, Suite 4" />
              </div>
            </div>

            <!-- Step 2: Branding -->
            <div *ngIf="step === 2" [formGroup]="brandingForm" class="space-y-5">
              <div>
                <h2 class="text-2xl font-extrabold font-display text-brand-navy">Customize your brand</h2>
                <p class="text-sm text-slate-500 mt-1">Upload your logo and choose a signature card theme.</p>
              </div>

              <div>
                <label class="ll-label">Business logo (PNG/JPG/WEBP, max 2 MB)</label>
                <div class="flex items-center gap-4">
                  <div class="h-16 w-16 rounded-2xl bg-slate-100 border border-slate-200 overflow-hidden flex items-center justify-center shrink-0">
                    <img *ngIf="logoPreviewUrl" [src]="logoPreviewUrl" alt="Logo preview" class="h-full w-full object-cover" />
                    <lucide-icon *ngIf="!logoPreviewUrl" name="building-2" class="h-6 w-6 text-slate-400"></lucide-icon>
                  </div>
                  <div class="flex-1">
                    <label class="ll-btn-secondary cursor-pointer text-xs">
                      <lucide-icon name="upload" class="h-4 w-4"></lucide-icon>
                      <span>{{ uploadingLogo ? 'Uploading...' : 'Upload Logo' }}</span>
                      <input type="file" accept="image/png,image/jpeg,image/webp,image/svg+xml" class="sr-only" (change)="onLogoSelected($event)" />
                    </label>
                    <p class="text-[11px] text-slate-400 mt-1.5">Optional — we show your salon initials if skipped.</p>
                  </div>
                </div>
              </div>

              <div>
                <label class="ll-label">Brand color</label>
                <div class="flex items-center gap-3">
                  <input type="color" formControlName="brandColor" class="h-10 w-14 rounded-lg border border-slate-200 cursor-pointer p-0.5 bg-white" />
                  <input type="text" formControlName="brandColor" class="ll-input max-w-[140px] font-mono uppercase" />
                </div>
              </div>

              <div>
                <label class="ll-label">Loyalty card style</label>
                <div class="grid sm:grid-cols-2 gap-3">
                  <button
                    *ngFor="let t of themes"
                    type="button"
                    (click)="brandingForm.controls.cardTheme.setValue(t.id)"
                    class="flex items-center gap-3 p-3 rounded-2xl border text-left transition-all"
                    [ngClass]="brandingForm.controls.cardTheme.value === t.id ? 'border-brand-indigo bg-indigo-50/60 ring-2 ring-brand-indigo/20' : 'border-slate-200 hover:border-slate-300'"
                  >
                    <span class="h-9 w-9 rounded-xl shrink-0 shadow-sm" [ngClass]="t.bgClass"></span>
                    <div class="min-w-0">
                      <p class="text-xs font-bold text-brand-navy">{{ t.name }}</p>
                      <p class="text-[11px] text-slate-500 truncate">{{ t.tagline }}</p>
                    </div>
                  </button>
                </div>
              </div>
            </div>

            <!-- Step 3: Loyalty Program -->
            <div *ngIf="step === 3" [formGroup]="programForm" class="space-y-4">
              <div>
                <h2 class="text-2xl font-extrabold font-display text-brand-navy">Set your reward rule</h2>
                <p class="text-sm text-slate-500 mt-1">Default: 5 paid haircuts = 5 stamps, 6th haircut is FREE.</p>
              </div>

              <div>
                <label class="ll-label">Program name</label>
                <input formControlName="programName" class="ll-input" />
              </div>

              <div class="grid sm:grid-cols-2 gap-4">
                <div>
                  <label class="ll-label">Required stamps</label>
                  <input type="number" min="2" max="10" formControlName="requiredStamps" class="ll-input" />
                </div>
                <div>
                  <label class="ll-label">Reward validity (days, optional)</label>
                  <input type="number" min="7" max="365" formControlName="rewardValidityDays" placeholder="No expiry" class="ll-input" />
                </div>
              </div>

              <div>
                <label class="ll-label">Reward title</label>
                <input formControlName="rewardTitle" class="ll-input" placeholder="Free Haircut" />
              </div>

              <div>
                <label class="ll-label">Reward description (shown when unlocked)</label>
                <textarea rows="2" formControlName="rewardDescription" class="ll-input" placeholder="Congratulations! Your next haircut is FREE."></textarea>
              </div>
            </div>

            <!-- Step 4: Generate & Save QR Code -->
            <div *ngIf="step === 4" class="space-y-5 text-center py-4">
              <div class="h-14 w-14 rounded-2xl bg-indigo-50 text-brand-indigo flex items-center justify-center mx-auto">
                <lucide-icon name="qr-code" class="h-7 w-7"></lucide-icon>
              </div>
              <div>
                <h2 class="text-2xl font-extrabold font-display text-brand-navy">Ready to generate your QR code</h2>
                <p class="text-sm text-slate-500 mt-1 max-w-md mx-auto">
                  We'll create your business workspace, active loyalty program, and a unique secure registration QR code ready for your front counter.
                </p>
              </div>

              <div class="rounded-2xl bg-slate-50 border border-slate-200/80 p-4 text-left text-xs space-y-2 max-w-md mx-auto">
                <div class="flex justify-between"><span class="text-slate-500">Business</span><span class="font-bold">{{ businessForm.controls.name.value }}</span></div>
                <div class="flex justify-between"><span class="text-slate-500">Program</span><span class="font-bold">{{ programForm.controls.programName.value }}</span></div>
                <div class="flex justify-between"><span class="text-slate-500">Rule</span><span class="font-bold">{{ programForm.controls.requiredStamps.value }} stamps → {{ programForm.controls.rewardTitle.value }}</span></div>
                <div class="flex justify-between"><span class="text-slate-500">Theme</span><span class="font-bold capitalize">{{ brandingForm.controls.cardTheme.value.replace('_', ' ') }}</span></div>
              </div>

              <div *ngIf="submitError" class="rounded-xl bg-rose-50 border border-rose-200 px-4 py-3 text-xs text-rose-700 font-medium">
                {{ submitError }}
              </div>
            </div>

            <!-- Step 5: Success -->
            <div *ngIf="step === 5" class="text-center space-y-5 py-4">
              <div class="h-16 w-16 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center mx-auto animate-stamp-pop">
                <lucide-icon name="check-circle-2" class="h-9 w-9"></lucide-icon>
              </div>
              <div>
                <h2 class="text-2xl font-extrabold font-display text-brand-navy">You're all set!</h2>
                <p class="text-sm text-slate-500 mt-1">
                  Your digital loyalty program and counter registration QR code are live.
                </p>
              </div>

              <div class="flex justify-center" *ngIf="generatedQrUrl">
                <app-qr-display
                  [value]="generatedQrUrl"
                  [size]="200"
                  [logoUrl]="logoPreviewUrl"
                  [filename]="qrFilename"
                ></app-qr-display>
              </div>

              <div class="flex flex-wrap justify-center gap-3 pt-2">
                <button type="button" (click)="goToDashboard()" class="ll-btn-primary px-6 py-3">
                  <span>Open Owner Dashboard</span>
                  <lucide-icon name="arrow-right" class="h-4 w-4"></lucide-icon>
                </button>
              </div>
            </div>

            <!-- Navigation Buttons -->
            <div *ngIf="step < 5" class="mt-8 pt-6 border-t border-slate-100 flex items-center justify-between gap-3">
              <button
                type="button"
                (click)="prevStep()"
                [disabled]="step === 1 || submitting"
                class="ll-btn-secondary"
              >
                <lucide-icon name="arrow-left" class="h-4 w-4"></lucide-icon>
                <span>Back</span>
              </button>

              <button
                *ngIf="step < 4"
                type="button"
                (click)="nextStep()"
                class="ll-btn-primary"
              >
                <span>Continue</span>
                <lucide-icon name="arrow-right" class="h-4 w-4"></lucide-icon>
              </button>

              <button
                *ngIf="step === 4"
                type="button"
                (click)="finishOnboarding()"
                [disabled]="submitting"
                class="ll-btn-success"
              >
                <lucide-icon *ngIf="submitting" name="refresh-cw" class="h-4 w-4 animate-spin"></lucide-icon>
                <lucide-icon *ngIf="!submitting" name="sparkles" class="h-4 w-4"></lucide-icon>
                <span>{{ submitting ? 'Creating your workspace...' : 'Create Program & Generate QR' }}</span>
              </button>
            </div>
          </div>

          <!-- Live Loyalty Card Preview -->
          <div class="lg:col-span-5 lg:sticky lg:top-8 space-y-4">
            <p class="text-xs font-bold uppercase tracking-widest text-slate-400 text-center">Live Customer Card Preview</p>
            <app-loyalty-card-preview
              [businessName]="businessForm.controls.name.value || 'Your Salon Name'"
              [programName]="programForm.controls.programName.value || 'Haircut Rewards Club'"
              [logoUrl]="logoPreviewUrl"
              customerName="Sample Customer"
              customerCode="LL-PREVIEW"
              [currentStamps]="3"
              [requiredStamps]="programForm.controls.requiredStamps.value || 5"
              [rewardDescription]="programForm.controls.rewardDescription.value || 'Your next haircut is FREE.'"
              [theme]="brandingForm.controls.cardTheme.value"
            ></app-loyalty-card-preview>
          </div>
        </div>
      </div>
    </div>
  `
})
export class OnboardingComponent {
  step = 1;
  stepLabels = ['Business', 'Branding', 'Program', 'Generate QR', 'Done'];
  themes = CARD_THEMES;
  logoPreviewUrl: string | null = null;
  uploadedLogoUrl: string | null = null;
  uploadingLogo = false;
  submitting = false;
  submitError = '';
  generatedQrUrl = '';

  get qrFilename(): string {
    const slug = (this.businessForm.controls.name.value || 'loyalloop')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-');
    return `${slug}-join-qr`;
  }

  businessForm = this.fb.nonNullable.group({
    name: ['', [Validators.required, Validators.minLength(2)]],
    category: ['Barbershop', [Validators.required]],
    ownerName: [this.auth.profile?.full_name || '', [Validators.required]],
    phone: [this.auth.profile?.phone || '', [Validators.required, mobileValidator()]],
    email: [this.auth.profile?.email || this.auth.user?.email || '', [Validators.required, Validators.email]],
    address: ['', [Validators.required]]
  });

  brandingForm = this.fb.nonNullable.group({
    brandColor: ['#5145CD', [Validators.required, hexColorValidator()]],
    cardTheme: ['indigo_wave' as CardTheme, [Validators.required]]
  });

  programForm = this.fb.nonNullable.group({
    programName: ['Haircut Rewards Club', [Validators.required, Validators.minLength(2)]],
    requiredStamps: [5, [Validators.required, Validators.min(2), Validators.max(10)]],
    rewardTitle: ['Free Haircut', [Validators.required]],
    rewardDescription: ['Congratulations! Your next haircut is FREE.', [Validators.required]],
    rewardValidityDays: [null as number | null]
  });

  constructor(
    private readonly fb: FormBuilder,
    readonly auth: AuthService,
    private readonly businessService: BusinessService,
    private readonly toast: ToastService,
    private readonly router: Router
  ) {}

  async logout(): Promise<void> {
    await this.auth.signOut();
    await this.router.navigateByUrl('/auth/login');
  }

  async onLogoSelected(event: Event): Promise<void> {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    if (!file) return;

    this.logoPreviewUrl = URL.createObjectURL(file);
    this.uploadingLogo = true;
    const res = await this.businessService.uploadLogo(file);
    this.uploadingLogo = false;

    if (res.error) {
      this.toast.warning('Logo kept locally', res.error);
      return;
    }
    this.uploadedLogoUrl = res.data;
    this.toast.success('Logo uploaded');
  }

  nextStep(): void {
    if (this.step === 1 && this.businessForm.invalid) {
      this.businessForm.markAllAsTouched();
      this.toast.warning('Complete required fields', 'Please fill in all business details before continuing.');
      return;
    }
    if (this.step === 2 && this.brandingForm.invalid) {
      this.brandingForm.markAllAsTouched();
      return;
    }
    if (this.step === 3 && this.programForm.invalid) {
      this.programForm.markAllAsTouched();
      this.toast.warning('Check program settings', 'Please enter a valid program name and stamp count (2–10).');
      return;
    }
    this.step = Math.min(5, this.step + 1);
  }

  prevStep(): void {
    this.step = Math.max(1, this.step - 1);
  }

  async finishOnboarding(): Promise<void> {
    this.submitting = true;
    this.submitError = '';

    const b = this.businessForm.getRawValue();
    const br = this.brandingForm.getRawValue();
    const p = this.programForm.getRawValue();

    const res = await this.businessService.completeOnboarding({
      name: b.name,
      category: b.category,
      ownerName: b.ownerName,
      phone: b.phone,
      email: b.email,
      address: b.address,
      logoUrl: this.uploadedLogoUrl,
      brandColor: br.brandColor,
      cardTheme: br.cardTheme,
      programName: p.programName,
      requiredStamps: Number(p.requiredStamps),
      rewardTitle: p.rewardTitle,
      rewardDescription: p.rewardDescription,
      rewardValidityDays: p.rewardValidityDays ? Number(p.rewardValidityDays) : null
    });

    this.submitting = false;

    if (res.error || !res.data) {
      this.submitError = res.error || 'Could not complete onboarding.';
      return;
    }

    this.generatedQrUrl = buildAppUrl(`/join/${res.data.registration_qr_token}`);
    this.step = 5;
    this.toast.success('Workspace created!', 'Your loyalty program is live.');
  }

  goToDashboard(): void {
    this.router.navigateByUrl('/dashboard');
  }
}
