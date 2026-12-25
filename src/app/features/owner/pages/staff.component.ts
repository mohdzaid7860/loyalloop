import { CommonModule } from '@angular/common';
import { Component, OnInit } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { LucideAngularModule } from 'lucide-angular';
import { BusinessMember, MemberRole } from '../../../core/models/domain.models';
import { AuthService } from '../../../core/services/auth.service';
import { ConfirmService } from '../../../core/services/confirm.service';
import { StaffService } from '../../../core/services/staff.service';
import { ToastService } from '../../../core/services/toast.service';
import { getInitials } from '../../../core/utils/formatters';
import { BadgeComponent } from '../../../shared/components/badge.component';
import { EmptyStateComponent } from '../../../shared/components/empty-state.component';
import { ModalComponent } from '../../../shared/components/modal.component';
import { SkeletonComponent } from '../../../shared/components/skeleton.component';

@Component({
  selector: 'app-owner-staff',
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    LucideAngularModule,
    BadgeComponent,
    EmptyStateComponent,
    ModalComponent,
    SkeletonComponent
  ],
  template: `
    <div class="space-y-6">
      <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 class="text-2xl font-extrabold font-display text-brand-navy">Staff Management</h1>
          <p class="text-sm text-slate-500 mt-0.5">Authorize barbers and stylists to scan QR codes and issue stamps for your salon.</p>
        </div>
        <button type="button" (click)="openAdd()" class="ll-btn-primary text-sm">
          <lucide-icon name="user-plus" class="h-4 w-4"></lucide-icon>
          <span>Add Staff Member</span>
        </button>
      </div>

      <app-skeleton *ngIf="loading" variant="table"></app-skeleton>

      <app-empty-state
        *ngIf="!loading && members.length === 0"
        icon="users"
        title="No team members yet"
        description="Add barbers or stylists so they can log in and stamp customer cards securely."
        actionLabel="Add First Staff Member"
        actionIcon="user-plus"
        (action)="openAdd()"
      ></app-empty-state>

      <div *ngIf="!loading && members.length > 0" class="ll-table-wrap">
        <table class="ll-table">
          <thead>
            <tr>
              <th>Member</th>
              <th>Role</th>
              <th>Stamps Issued</th>
              <th>Status</th>
              <th class="text-right">Action</th>
            </tr>
          </thead>
          <tbody>
            <tr *ngFor="let m of members">
              <td>
                <div class="flex items-center gap-3">
                  <div class="h-9 w-9 rounded-full bg-violet-50 text-brand-violet font-bold text-xs flex items-center justify-center">
                    {{ initials(m.display_name) }}
                  </div>
                  <div>
                    <p class="font-semibold text-brand-navy">{{ m.display_name }}</p>
                    <p class="text-xs text-slate-500">{{ m.invited_email || 'Linked account' }}</p>
                  </div>
                </div>
              </td>
              <td>
                <app-badge [variant]="m.role === 'owner' ? 'indigo' : m.role === 'manager' ? 'violet' : 'cyan'">
                  {{ m.role }}
                </app-badge>
              </td>
              <td class="font-bold text-brand-navy">{{ m.stamps_issued_count || 0 }}</td>
              <td>
                <app-badge [variant]="m.is_active ? 'emerald' : 'rose'" [dot]="true">
                  {{ m.is_active ? 'Active' : 'Disabled' }}
                </app-badge>
              </td>
              <td class="text-right">
                <button
                  *ngIf="m.role !== 'owner'"
                  type="button"
                  (click)="toggleActive(m)"
                  class="ll-btn-secondary text-xs px-3 py-1.5"
                >
                  {{ m.is_active ? 'Deactivate' : 'Activate' }}
                </button>
                <span *ngIf="m.role === 'owner'" class="text-xs text-slate-400">Owner</span>
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      <app-modal [open]="showModal" title="Add Staff Member" subtitle="Staff can only access and issue stamps for your assigned business." (closed)="showModal = false">
        <form [formGroup]="form" class="space-y-4">
          <div>
            <label class="ll-label">Display name</label>
            <input formControlName="displayName" class="ll-input" placeholder="Marcus Cole" />
          </div>
          <div>
            <label class="ll-label">Email address</label>
            <input formControlName="email" type="email" class="ll-input" placeholder="marcus@yoursalon.com" />
          </div>
          <div>
            <label class="ll-label">Role</label>
            <select formControlName="role" class="ll-input">
              <option value="staff">Staff (Scanner &amp; Stamps)</option>
              <option value="manager">Manager (Scanner &amp; Oversight)</option>
            </select>
          </div>
          <p class="text-[11px] text-slate-500 bg-slate-50 p-3 rounded-xl">
            If this staff member already registered an account with this email, it links automatically. Otherwise link their user ID from Supabase Auth after they sign up.
          </p>
        </form>
        <div modal-footer class="flex items-center gap-2">
          <button type="button" class="ll-btn-secondary" (click)="showModal = false">Cancel</button>
          <button type="button" class="ll-btn-primary" [disabled]="saving || form.invalid" (click)="save()">
            {{ saving ? 'Adding...' : 'Add Staff Member' }}
          </button>
        </div>
      </app-modal>
    </div>
  `
})
export class StaffComponent implements OnInit {
  loading = true;
  saving = false;
  showModal = false;
  members: BusinessMember[] = [];

  form = this.fb.nonNullable.group({
    displayName: ['', [Validators.required, Validators.minLength(2)]],
    email: ['', [Validators.required, Validators.email]],
    role: ['staff' as MemberRole, [Validators.required]]
  });

  constructor(
    private readonly fb: FormBuilder,
    private readonly auth: AuthService,
    private readonly staffService: StaffService,
    private readonly confirm: ConfirmService,
    private readonly toast: ToastService
  ) {}

  async ngOnInit(): Promise<void> {
    await this.load();
  }

  private async load(): Promise<void> {
    this.loading = true;
    try {
      await this.auth.ensureInitialized();
      const biz = this.auth.activeBusiness ?? (await this.auth.refreshActiveBusiness());
      if (!biz) {
        return;
      }
      const res = await this.staffService.getStaffMembers(biz.id);
      if (res.error) this.toast.error('Failed to load staff', res.error);
      this.members = res.data ?? [];
    } finally {
      this.loading = false;
    }
  }

  openAdd(): void {
    this.form.reset({ displayName: '', email: '', role: 'staff' });
    this.showModal = true;
  }

  async save(): Promise<void> {
    const biz = this.auth.activeBusiness;
    if (!biz || this.form.invalid) return;
    this.saving = true;
    const v = this.form.getRawValue();
    const res = await this.staffService.addStaffMember({
      businessId: biz.id,
      displayName: v.displayName,
      email: v.email,
      role: v.role
    });
    this.saving = false;
    if (res.error) {
      this.toast.error('Could not add staff', res.error);
      return;
    }
    this.showModal = false;
    this.toast.success('Staff member added', `${v.displayName} has been assigned to your business.`);
    await this.load();
  }

  async toggleActive(member: BusinessMember): Promise<void> {
    const next = !member.is_active;
    const ok = await this.confirm.confirm({
      title: next ? 'Activate staff member?' : 'Deactivate staff member?',
      message: next
        ? `${member.display_name} will regain access to the scanner.`
        : `${member.display_name} will immediately lose permission to issue stamps or redeem rewards.`,
      confirmLabel: next ? 'Activate' : 'Deactivate',
      variant: next ? 'success' : 'danger'
    });
    if (!ok) return;

    const res = await this.staffService.updateStaffMember(member.id, { is_active: next });
    if (res.error) {
      this.toast.error('Update failed', res.error);
      return;
    }
    this.toast.success(next ? 'Staff activated' : 'Staff deactivated');
    await this.load();
  }

  initials(name: string): string {
    return getInitials(name);
  }
}
