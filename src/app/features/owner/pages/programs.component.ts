import { CommonModule } from '@angular/common';
import { Component, OnInit } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { LucideAngularModule } from 'lucide-angular';
import { CARD_THEMES, CardTheme, LoyaltyProgram } from '../../../core/models/domain.models';
import { AuthService } from '../../../core/services/auth.service';
import { LoyaltyService } from '../../../core/services/loyalty.service';
import { ToastService } from '../../../core/services/toast.service';
import { LoyaltyCardPreviewComponent } from '../../../shared/components/loyalty-card-preview.component';
import { SkeletonComponent } from '../../../shared/components/skeleton.component';

@Component({
  selector: 'app-owner-programs',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, LucideAngularModule, LoyaltyCardPreviewComponent, SkeletonComponent],
  template: `
    <div class="space-y-6">
      <div>
        <h1 class="text-2xl font-extrabold font-display text-brand-navy">Loyalty Program &amp; Card Builder</h1>
        <p class="text-sm text-slate-500 mt-0.5">Customize your active stamp rule, reward message, and digital card theme.</p>
      </div>

      <app-skeleton *ngIf="loading" variant="card"></app-skeleton>

      <div *ngIf="!loading" class="grid lg:grid-cols-12 gap-8 items-start">
        <form [formGroup]="form" (ngSubmit)="save()" class="lg:col-span-7 ll-card p-6 space-y-5">
          <div>
            <label class="ll-label">Program name</label>
            <input formControlName="name" class="ll-input" />
          </div>

          <div class="grid sm:grid-cols-2 gap-4">
            <div>
              <label class="ll-label">Required stamps (default: 5)</label>
              <input type="number" min="2" max="10" formControlName="required_stamps" class="ll-input" />
            </div>
            <div>
              <label class="ll-label">Reward validity (days)</label>
              <input type="number" min="7" max="365" formControlName="reward_validity_days" placeholder="No expiry" class="ll-input" />
            </div>
          </div>

          <div>
            <label class="ll-label">Reward title</label>
            <input formControlName="reward_title" class="ll-input" />
          </div>

          <div>
            <label class="ll-label">Unlocked reward message</label>
            <textarea rows="2" formControlName="reward_description" class="ll-input"></textarea>
          </div>

          <div>
            <label class="ll-label">Card Theme</label>
            <div class="grid sm:grid-cols-2 gap-3">
              <button
                *ngFor="let t of themes"
                type="button"
                (click)="form.controls.card_theme.setValue(t.id)"
                class="flex items-center gap-3 p-3 rounded-2xl border text-left transition-all"
                [ngClass]="form.controls.card_theme.value === t.id ? 'border-brand-indigo bg-indigo-50/60 ring-2 ring-brand-indigo/20' : 'border-slate-200 hover:border-slate-300'"
              >
                <span class="h-9 w-9 rounded-xl shrink-0 shadow-sm" [ngClass]="t.bgClass"></span>
                <div class="min-w-0">
                  <p class="text-xs font-bold text-brand-navy">{{ t.name }}</p>
                  <p class="text-[11px] text-slate-500 truncate">{{ t.tagline }}</p>
                </div>
              </button>
            </div>
          </div>

          <div class="pt-4 border-t border-slate-100 flex items-center justify-between gap-3">
            <label class="inline-flex items-center gap-2 text-xs font-medium text-slate-600 cursor-pointer">
              <input type="checkbox" [checked]="previewUnlocked" (change)="previewUnlocked = !previewUnlocked" class="rounded border-slate-300 text-brand-indigo" />
              <span>Preview unlocked state</span>
            </label>
            <button type="submit" [disabled]="saving || form.invalid || !program" class="ll-btn-primary">
              <span>{{ saving ? 'Saving...' : 'Save Program Changes' }}</span>
            </button>
          </div>
        </form>

        <div class="lg:col-span-5 lg:sticky lg:top-8 space-y-3">
          <p class="text-xs font-bold uppercase tracking-widest text-slate-400 text-center">Live Preview</p>
          <app-loyalty-card-preview
            [businessName]="auth.activeBusiness?.name || 'Your Salon Name'"
            [programName]="form.controls.name.value"
            [logoUrl]="auth.activeBusiness?.logo_url || null"
            customerName="Priya Sharma"
            customerCode="LL-5910D2"
            [currentStamps]="previewUnlocked ? form.controls.required_stamps.value : 3"
            [requiredStamps]="form.controls.required_stamps.value"
            [rewardDescription]="form.controls.reward_description.value"
            [theme]="form.controls.card_theme.value"
          ></app-loyalty-card-preview>
        </div>
      </div>
    </div>
  `
})
export class ProgramsComponent implements OnInit {
  loading = true;
  saving = false;
  previewUnlocked = false;
  themes = CARD_THEMES;
  program: LoyaltyProgram | null = null;

  form = this.fb.nonNullable.group({
    name: ['Haircut Rewards Club', [Validators.required, Validators.minLength(2)]],
    required_stamps: [5, [Validators.required, Validators.min(2), Validators.max(10)]],
    reward_title: ['Free Haircut', [Validators.required]],
    reward_description: ['Congratulations! Your next haircut is FREE.', [Validators.required]],
    reward_validity_days: [null as number | null],
    card_theme: ['indigo_wave' as CardTheme, [Validators.required]]
  });

  constructor(
    private readonly fb: FormBuilder,
    readonly auth: AuthService,
    private readonly loyalty: LoyaltyService,
    private readonly toast: ToastService
  ) {}

  async ngOnInit(): Promise<void> {
    try {
      await this.auth.ensureInitialized();
      const biz = this.auth.activeBusiness ?? (await this.auth.refreshActiveBusiness());
      if (!biz) {
        return;
      }
      const res = await this.loyalty.getActiveProgram(biz.id);
      if (res.error) this.toast.error('Failed to load program', res.error);
      if (res.data) {
        this.program = res.data;
        this.form.patchValue({
          name: res.data.name,
          required_stamps: res.data.required_stamps,
          reward_title: res.data.reward_title,
          reward_description: res.data.reward_description,
          reward_validity_days: res.data.reward_validity_days,
          card_theme: res.data.card_theme
        });
      }
    } finally {
      this.loading = false;
    }
  }

  async save(): Promise<void> {
    if (!this.program || this.form.invalid) return;
    this.saving = true;
    const raw = this.form.getRawValue();
    const res = await this.loyalty.updateProgram(this.program.id, {
      name: raw.name,
      required_stamps: Number(raw.required_stamps),
      reward_title: raw.reward_title,
      reward_description: raw.reward_description,
      reward_validity_days: raw.reward_validity_days ? Number(raw.reward_validity_days) : null,
      card_theme: raw.card_theme
    });
    this.saving = false;
    if (res.error) {
      this.toast.error('Save failed', res.error);
      return;
    }
    this.program = res.data;
    this.toast.success('Program updated', 'Your changes apply to all digital cards immediately.');
  }
}
