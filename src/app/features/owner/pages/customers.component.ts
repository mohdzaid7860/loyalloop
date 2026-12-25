import { CommonModule } from '@angular/common';
import { Component, OnInit } from '@angular/core';
import { FormBuilder, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterModule } from '@angular/router';
import { LucideAngularModule } from 'lucide-angular';
import { Customer, LoyaltyProgram } from '../../../core/models/domain.models';
import { AuthService } from '../../../core/services/auth.service';
import { LoyaltyService } from '../../../core/services/loyalty.service';
import { ToastService } from '../../../core/services/toast.service';
import { formatRelativeTime, getInitials } from '../../../core/utils/formatters';
import { mobileValidator } from '../../../core/utils/validators';
import { BadgeComponent } from '../../../shared/components/badge.component';
import { EmptyStateComponent } from '../../../shared/components/empty-state.component';
import { ModalComponent } from '../../../shared/components/modal.component';
import { SkeletonComponent } from '../../../shared/components/skeleton.component';

@Component({
  selector: 'app-owner-customers',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    ReactiveFormsModule,
    RouterModule,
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
          <h1 class="text-2xl font-extrabold font-display text-brand-navy">Customers</h1>
          <p class="text-sm text-slate-500 mt-0.5">Search members, view stamp balances, and register walk-ins.</p>
        </div>
        <button type="button" (click)="openAddModal()" class="ll-btn-primary text-sm">
          <lucide-icon name="user-plus" class="h-4 w-4"></lucide-icon>
          <span>Add Customer</span>
        </button>
      </div>

      <!-- Search & Filters -->
      <div class="ll-card p-4 flex flex-col sm:flex-row gap-3 items-stretch sm:items-center">
        <div class="relative flex-1">
          <lucide-icon name="search" class="h-4 w-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2"></lucide-icon>
          <input
            type="text"
            [(ngModel)]="searchQuery"
            placeholder="Search by customer name, ID, or mobile number..."
            class="ll-input pl-10"
          />
        </div>
        <select [(ngModel)]="statusFilter" class="ll-input sm:w-52">
          <option value="all">All Customers</option>
          <option value="reward_unlocked">Reward Unlocked</option>
          <option value="active">Collecting Stamps</option>
          <option value="returning">Returning (2+ visits)</option>
        </select>
      </div>

      <!-- Loading -->
      <div *ngIf="loading" class="ll-card p-4">
        <app-skeleton variant="table" [rows]="5"></app-skeleton>
      </div>

      <!-- Empty -->
      <app-empty-state
        *ngIf="!loading && filteredCustomers.length === 0"
        icon="users"
        title="No matching customers"
        [description]="customers.length === 0 ? 'Add your first walk-in customer or share your counter QR poster.' : 'Try clearing your search or status filter.'"
        [actionLabel]="customers.length === 0 ? 'Register First Customer' : undefined"
        actionIcon="user-plus"
        (action)="openAddModal()"
      ></app-empty-state>

      <!-- Table -->
      <div *ngIf="!loading && filteredCustomers.length > 0" class="ll-table-wrap">
        <table class="ll-table">
          <thead>
            <tr>
              <th>Customer</th>
              <th>Mobile</th>
              <th>Stamps</th>
              <th>Total Visits</th>
              <th>Reward Status</th>
              <th>Last Visit</th>
              <th class="text-right">Action</th>
            </tr>
          </thead>
          <tbody>
            <tr *ngFor="let c of filteredCustomers">
              <td>
                <div class="flex items-center gap-3">
                  <div class="h-9 w-9 rounded-full bg-indigo-50 text-brand-indigo font-bold text-xs flex items-center justify-center shrink-0">
                    {{ initials(c.full_name) }}
                  </div>
                  <div>
                    <p class="font-semibold text-brand-navy">{{ c.full_name }}</p>
                    <p class="text-[11px] font-mono text-slate-400">{{ c.customer_code }}</p>
                  </div>
                </div>
              </td>
              <td class="font-mono text-xs text-slate-600">{{ c.mobile_raw }}</td>
              <td>
                <span class="font-bold text-brand-navy">{{ c.card?.current_stamps || 0 }}</span>
                <span class="text-slate-400"> / {{ program?.required_stamps || 5 }}</span>
              </td>
              <td>{{ c.card?.total_visits || 0 }}</td>
              <td>
                <app-badge [variant]="c.card?.status === 'reward_unlocked' ? 'emerald' : 'indigo'" [dot]="true">
                  {{ c.card?.status === 'reward_unlocked' ? 'Free Cut Ready' : 'Collecting' }}
                </app-badge>
              </td>
              <td class="text-xs text-slate-500">{{ relTime(c.card?.last_visit_at) }}</td>
              <td class="text-right">
                <a [routerLink]="['/dashboard/customers', c.id]" class="ll-btn-secondary text-xs px-3 py-1.5">
                  View Profile
                </a>
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      <!-- Add Customer Modal -->
      <app-modal
        [open]="showAddModal"
        title="Register New Customer"
        subtitle="Duplicate mobile numbers within your business are prevented automatically."
        (closed)="showAddModal = false"
      >
        <form [formGroup]="addForm" class="space-y-4">
          <div>
            <label class="ll-label">Full name</label>
            <input formControlName="fullName" class="ll-input" placeholder="Samira Khan" />
          </div>
          <div>
            <label class="ll-label">Mobile number</label>
            <input formControlName="mobile" type="tel" class="ll-input" placeholder="+1 555 987 6543" />
          </div>
          <div>
            <label class="ll-label">Email (optional)</label>
            <input formControlName="email" type="email" class="ll-input" placeholder="samira@example.com" />
          </div>
          <label class="flex items-start gap-2.5 text-xs text-slate-600 cursor-pointer">
            <input type="checkbox" formControlName="marketingConsent" class="mt-0.5 rounded border-slate-300 text-brand-indigo focus:ring-brand-indigo" />
            <span>Customer consents to receive relevant loyalty &amp; reward notifications.</span>
          </label>
          <div *ngIf="addError" class="rounded-xl bg-rose-50 border border-rose-200 px-3 py-2 text-xs text-rose-700">
            {{ addError }}
          </div>
        </form>

        <div modal-footer class="flex items-center gap-2">
          <button type="button" class="ll-btn-secondary" (click)="showAddModal = false">Cancel</button>
          <button type="button" class="ll-btn-primary" [disabled]="saving || addForm.invalid" (click)="registerCustomer()">
            {{ saving ? 'Saving...' : 'Create Customer & Card' }}
          </button>
        </div>
      </app-modal>
    </div>
  `
})
export class CustomersComponent implements OnInit {
  loading = true;
  customers: Customer[] = [];
  program: LoyaltyProgram | null = null;
  searchQuery = '';
  statusFilter = 'all';

  showAddModal = false;
  saving = false;
  addError = '';

  addForm = this.fb.nonNullable.group({
    fullName: ['', [Validators.required, Validators.minLength(2)]],
    mobile: ['', [Validators.required, mobileValidator()]],
    email: ['', [Validators.email]],
    marketingConsent: [true]
  });

  constructor(
    private readonly fb: FormBuilder,
    private readonly auth: AuthService,
    private readonly loyalty: LoyaltyService,
    private readonly toast: ToastService
  ) {}

  get filteredCustomers(): Customer[] {
    const q = this.searchQuery.trim().toLowerCase();
    return this.customers.filter(c => {
      if (this.statusFilter === 'reward_unlocked' && c.card?.status !== 'reward_unlocked') return false;
      if (this.statusFilter === 'active' && c.card?.status === 'reward_unlocked') return false;
      if (this.statusFilter === 'returning' && (c.card?.total_visits || 0) < 2) return false;
      if (!q) return true;
      return (
        c.full_name.toLowerCase().includes(q) ||
        c.mobile_raw.toLowerCase().includes(q) ||
        c.customer_code.toLowerCase().includes(q)
      );
    });
  }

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
      const [custRes, progRes] = await Promise.all([
        this.loyalty.getCustomers(biz.id),
        this.loyalty.getActiveProgram(biz.id)
      ]);
      if (custRes.error) this.toast.error('Failed to load customers', custRes.error);
      this.customers = custRes.data ?? [];
      this.program = progRes.data ?? null;
    } finally {
      this.loading = false;
    }
  }

  openAddModal(): void {
    this.addError = '';
    this.addForm.reset({ fullName: '', mobile: '', email: '', marketingConsent: true });
    this.showAddModal = true;
  }

  async registerCustomer(): Promise<void> {
    const biz = this.auth.activeBusiness;
    if (!biz || this.addForm.invalid) return;
    this.saving = true;
    this.addError = '';
    const v = this.addForm.getRawValue();
    const res = await this.loyalty.registerCustomerByStaff({
      businessId: biz.id,
      fullName: v.fullName,
      mobile: v.mobile,
      email: v.email || undefined,
      marketingConsent: v.marketingConsent
    });
    this.saving = false;
    if (res.error) {
      this.addError = res.error;
      return;
    }
    this.showAddModal = false;
    this.toast.success('Customer registered!', `Card ID ${res.data?.customer_code} issued.`);
    await this.load();
  }

  initials(name: string): string {
    return getInitials(name);
  }

  relTime(iso?: string | null): string {
    return formatRelativeTime(iso);
  }
}
