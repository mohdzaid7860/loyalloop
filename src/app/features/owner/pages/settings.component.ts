import { CommonModule } from '@angular/common';
import { Component, OnInit } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { LucideAngularModule } from 'lucide-angular';
import { AuthService } from '../../../core/services/auth.service';
import { BusinessService } from '../../../core/services/business.service';
import { ToastService } from '../../../core/services/toast.service';
import { hexColorValidator, mobileValidator } from '../../../core/utils/validators';

@Component({
  selector: 'app-owner-settings',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, LucideAngularModule],
  template: `
    <div class="max-w-3xl space-y-6">
      <div>
        <h1 class="text-2xl font-extrabold font-display text-brand-navy">Business Settings</h1>
        <p class="text-sm text-slate-500 mt-0.5">Update your salon profile, contact info, and logo branding.</p>
      </div>

      <form [formGroup]="form" (ngSubmit)="save()" class="ll-card p-6 sm:p-8 space-y-5">
        <div>
          <label class="ll-label">Business Logo</label>
          <div class="flex items-center gap-4">
            <div class="h-16 w-16 rounded-2xl bg-slate-100 border border-slate-200 overflow-hidden flex items-center justify-center shrink-0">
              <img *ngIf="logoUrl" [src]="logoUrl" alt="Business logo" class="h-full w-full object-cover" />
              <lucide-icon *ngIf="!logoUrl" name="building-2" class="h-6 w-6 text-slate-400"></lucide-icon>
            </div>
            <label class="ll-btn-secondary cursor-pointer text-xs">
              <lucide-icon name="upload" class="h-4 w-4"></lucide-icon>
              <span>{{ uploading ? 'Uploading...' : 'Change Logo' }}</span>
              <input type="file" accept="image/png,image/jpeg,image/webp,image/svg+xml" class="sr-only" (change)="uploadLogo($event)" />
            </label>
          </div>
        </div>

        <div class="grid sm:grid-cols-2 gap-4">
          <div>
            <label class="ll-label">Business name</label>
            <input formControlName="name" class="ll-input" />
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
            <input formControlName="owner_name" class="ll-input" />
          </div>
          <div>
            <label class="ll-label">Phone</label>
            <input formControlName="phone" class="ll-input" />
          </div>
        </div>

        <div class="grid sm:grid-cols-2 gap-4">
          <div>
            <label class="ll-label">Email</label>
            <input formControlName="email" type="email" class="ll-input" />
          </div>
          <div>
            <label class="ll-label">Brand color</label>
            <div class="flex items-center gap-2">
              <input type="color" formControlName="brand_color" class="h-10 w-12 rounded-lg border border-slate-200 p-0.5 cursor-pointer" />
              <input formControlName="brand_color" class="ll-input font-mono uppercase" />
            </div>
          </div>
        </div>

        <div>
          <label class="ll-label">Address</label>
          <input formControlName="address" class="ll-input" />
        </div>

        <div class="pt-4 border-t border-slate-100 flex justify-end">
          <button type="submit" [disabled]="saving || form.invalid" class="ll-btn-primary">
            {{ saving ? 'Saving...' : 'Save Settings' }}
          </button>
        </div>
      </form>
    </div>
  `
})
export class SettingsComponent implements OnInit {
  saving = false;
  uploading = false;
  logoUrl: string | null = null;

  form = this.fb.nonNullable.group({
    name: ['', [Validators.required, Validators.minLength(2)]],
    category: ['Barbershop', [Validators.required]],
    owner_name: ['', [Validators.required]],
    phone: ['', [Validators.required, mobileValidator()]],
    email: ['', [Validators.required, Validators.email]],
    address: [''],
    brand_color: ['#5145CD', [Validators.required, hexColorValidator()]]
  });

  constructor(
    private readonly fb: FormBuilder,
    private readonly auth: AuthService,
    private readonly businessService: BusinessService,
    private readonly toast: ToastService
  ) {}

  ngOnInit(): void {
    const biz = this.auth.activeBusiness;
    if (biz) {
      this.logoUrl = biz.logo_url;
      this.form.patchValue({
        name: biz.name,
        category: biz.category,
        owner_name: biz.owner_name,
        phone: biz.phone,
        email: biz.email,
        address: biz.address,
        brand_color: biz.brand_color
      });
    }
  }

  async uploadLogo(event: Event): Promise<void> {
    const file = (event.target as HTMLInputElement).files?.[0];
    if (!file) return;
    this.uploading = true;
    const res = await this.businessService.uploadLogo(file);
    this.uploading = false;
    if (res.error) {
      this.toast.error('Upload failed', res.error);
      return;
    }
    this.logoUrl = res.data;
    this.toast.success('Logo uploaded', 'Save settings to apply.');
  }

  async save(): Promise<void> {
    const biz = this.auth.activeBusiness;
    if (!biz || this.form.invalid) return;
    this.saving = true;
    const res = await this.businessService.updateBusiness(biz.id, {
      ...this.form.getRawValue(),
      logo_url: this.logoUrl
    });
    this.saving = false;
    if (res.error) {
      this.toast.error('Save failed', res.error);
      return;
    }
    this.toast.success('Settings saved');
  }
}
