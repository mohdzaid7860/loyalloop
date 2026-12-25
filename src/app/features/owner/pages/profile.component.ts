import { CommonModule } from '@angular/common';
import { Component, OnInit } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { LucideAngularModule } from 'lucide-angular';
import { AuthService } from '../../../core/services/auth.service';
import { ToastService } from '../../../core/services/toast.service';
import { passwordMatchValidator } from '../../../core/utils/validators';
import { BadgeComponent } from '../../../shared/components/badge.component';

@Component({
  selector: 'app-owner-profile',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, LucideAngularModule, BadgeComponent],
  template: `
    <div class="max-w-3xl space-y-6">
      <div>
        <h1 class="text-2xl font-extrabold font-display text-brand-navy">My Profile</h1>
        <p class="text-sm text-slate-500 mt-0.5">Manage your personal account details and password.</p>
      </div>

      <form [formGroup]="profileForm" (ngSubmit)="saveProfile()" class="ll-card p-6 space-y-4">
        <div class="flex items-center justify-between">
          <h2 class="text-base font-bold text-brand-navy">Account Details</h2>
          <app-badge variant="indigo">{{ auth.profile?.role || 'business_owner' }}</app-badge>
        </div>

        <div class="grid sm:grid-cols-2 gap-4">
          <div>
            <label class="ll-label">Full name</label>
            <input formControlName="full_name" class="ll-input" />
          </div>
          <div>
            <label class="ll-label">Phone</label>
            <input formControlName="phone" class="ll-input" />
          </div>
        </div>

        <div>
          <label class="ll-label">Email address</label>
          <input type="email" [value]="auth.profile?.email || auth.user?.email || ''" disabled class="ll-input" />
        </div>

        <div class="flex justify-end pt-2">
          <button type="submit" [disabled]="savingProfile || profileForm.invalid" class="ll-btn-primary text-sm">
            {{ savingProfile ? 'Saving...' : 'Update Profile' }}
          </button>
        </div>
      </form>

      <form [formGroup]="passwordForm" (ngSubmit)="changePassword()" class="ll-card p-6 space-y-4">
        <h2 class="text-base font-bold text-brand-navy">Change Password</h2>
        <div class="grid sm:grid-cols-2 gap-4">
          <div>
            <label class="ll-label">New password</label>
            <input type="password" formControlName="password" class="ll-input" placeholder="Min 8 characters" />
          </div>
          <div>
            <label class="ll-label">Confirm new password</label>
            <input type="password" formControlName="confirmPassword" class="ll-input" />
          </div>
        </div>
        <div class="flex justify-end pt-2">
          <button type="submit" [disabled]="savingPwd || passwordForm.invalid" class="ll-btn-secondary text-sm">
            {{ savingPwd ? 'Updating...' : 'Update Password' }}
          </button>
        </div>
      </form>
    </div>
  `
})
export class ProfileComponent implements OnInit {
  savingProfile = false;
  savingPwd = false;

  profileForm = this.fb.nonNullable.group({
    full_name: ['', [Validators.required, Validators.minLength(2)]],
    phone: ['']
  });

  passwordForm = this.fb.nonNullable.group(
    {
      password: ['', [Validators.required, Validators.minLength(8)]],
      confirmPassword: ['', [Validators.required]]
    },
    { validators: [passwordMatchValidator('password', 'confirmPassword')] }
  );

  constructor(
    private readonly fb: FormBuilder,
    readonly auth: AuthService,
    private readonly toast: ToastService
  ) {}

  ngOnInit(): void {
    this.profileForm.patchValue({
      full_name: this.auth.profile?.full_name || '',
      phone: this.auth.profile?.phone || ''
    });
  }

  async saveProfile(): Promise<void> {
    if (this.profileForm.invalid) return;
    this.savingProfile = true;
    const v = this.profileForm.getRawValue();
    const res = await this.auth.updateProfile({ full_name: v.full_name, phone: v.phone || null });
    this.savingProfile = false;
    if (res.error) {
      this.toast.error('Update failed', res.error);
      return;
    }
    this.toast.success('Profile updated');
  }

  async changePassword(): Promise<void> {
    if (this.passwordForm.invalid) return;
    this.savingPwd = true;
    const res = await this.auth.updatePassword(this.passwordForm.controls.password.value);
    this.savingPwd = false;
    if (res.error) {
      this.toast.error('Password change failed', res.error);
      return;
    }
    this.passwordForm.reset();
    this.toast.success('Password updated');
  }
}
