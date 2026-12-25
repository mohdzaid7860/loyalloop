import { CommonModule } from '@angular/common';
import { Component, OnInit } from '@angular/core';
import { LucideAngularModule } from 'lucide-angular';
import { Business, PlatformStats, Profile } from '../../core/models/domain.models';
import { AdminService } from '../../core/services/admin.service';
import { ConfirmService } from '../../core/services/confirm.service';
import { ToastService } from '../../core/services/toast.service';
import { formatShortDate } from '../../core/utils/formatters';
import { BadgeComponent } from '../../shared/components/badge.component';
import { EmptyStateComponent } from '../../shared/components/empty-state.component';
import { ModalComponent } from '../../shared/components/modal.component';
import { SkeletonComponent } from '../../shared/components/skeleton.component';
import { StatCardComponent } from '../../shared/components/stat-card.component';

@Component({
  selector: 'app-admin-dashboard',
  standalone: true,
  imports: [
    CommonModule,
    LucideAngularModule,
    StatCardComponent,
    BadgeComponent,
    EmptyStateComponent,
    ModalComponent,
    SkeletonComponent
  ],
  template: `
    <div class="space-y-6">
      <div>
        <h1 class="text-2xl sm:text-3xl font-extrabold font-display text-brand-navy">Platform Administration</h1>
        <p class="text-sm text-slate-500 mt-0.5">Monitor businesses, users, and platform-wide loyalty activity. Strictly gated by server-side RBAC.</p>
      </div>

      <!-- Platform KPIs -->
      <div *ngIf="loading" class="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <app-skeleton variant="card" *ngFor="let i of [1,2,3,4]"></app-skeleton>
      </div>

      <div *ngIf="!loading" class="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <app-stat-card label="Total Businesses" [value]="stats.total_businesses" icon="building-2" tone="indigo" [subtitle]="stats.active_businesses + ' active'"></app-stat-card>
        <app-stat-card label="Registered Customers" [value]="stats.total_customers" icon="users" tone="violet" subtitle="Across all salons"></app-stat-card>
        <app-stat-card label="Active Staff" [value]="stats.total_staff" icon="shield-check" tone="cyan" subtitle="Authorized operators"></app-stat-card>
        <app-stat-card label="Total Transactions" [value]="stats.total_transactions" icon="history" tone="emerald" [subtitle]="stats.total_rewards_redeemed + ' rewards redeemed'"></app-stat-card>
      </div>

      <!-- Tabs -->
      <div class="inline-flex rounded-2xl bg-white p-1.5 border border-slate-200 shadow-sm">
        <button
          type="button"
          (click)="activeTab = 'businesses'"
          class="px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold transition-all"
          [ngClass]="activeTab === 'businesses' ? 'bg-brand-navy text-white' : 'text-slate-600 hover:text-brand-navy'"
        >
          Businesses ({{ businesses.length }})
        </button>
        <button
          type="button"
          (click)="activeTab = 'users'"
          class="px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold transition-all"
          [ngClass]="activeTab === 'users' ? 'bg-brand-navy text-white' : 'text-slate-600 hover:text-brand-navy'"
        >
          Users ({{ profiles.length }})
        </button>
      </div>

      <!-- Businesses Table -->
      <ng-container *ngIf="activeTab === 'businesses' && !loading">
        <app-empty-state
          *ngIf="businesses.length === 0"
          icon="building-2"
          title="No businesses onboarded yet"
          description="Salons that complete onboarding will appear here for oversight and status management."
        ></app-empty-state>

        <div *ngIf="businesses.length > 0" class="ll-table-wrap">
          <table class="ll-table">
            <thead>
              <tr>
                <th>Business</th>
                <th>Owner</th>
                <th>Category</th>
                <th>Created</th>
                <th>Status</th>
                <th class="text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              <tr *ngFor="let b of businesses">
                <td>
                  <p class="font-bold text-brand-navy">{{ b.name }}</p>
                  <p class="text-[11px] font-mono text-slate-400">{{ b.slug }}</p>
                </td>
                <td>
                  <p class="font-medium text-brand-navy">{{ b.owner_name }}</p>
                  <p class="text-xs text-slate-500">{{ b.email }}</p>
                </td>
                <td>{{ b.category }}</td>
                <td class="text-xs text-slate-500">{{ fmt(b.created_at) }}</td>
                <td>
                  <app-badge [variant]="b.is_active ? 'emerald' : 'rose'" [dot]="true">
                    {{ b.is_active ? 'Active' : 'Disabled' }}
                  </app-badge>
                </td>
                <td class="text-right space-x-2 whitespace-nowrap">
                  <button type="button" (click)="selectedBusiness = b" class="ll-btn-secondary text-xs px-3 py-1.5">Details</button>
                  <button
                    type="button"
                    (click)="toggleBusiness(b)"
                    class="text-xs px-3 py-1.5 rounded-xl font-semibold"
                    [ngClass]="b.is_active ? 'bg-rose-50 text-rose-700 hover:bg-rose-100' : 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100'"
                  >
                    {{ b.is_active ? 'Disable' : 'Activate' }}
                  </button>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </ng-container>

      <!-- Users Table -->
      <ng-container *ngIf="activeTab === 'users' && !loading">
        <div *ngIf="profiles.length > 0" class="ll-table-wrap">
          <table class="ll-table">
            <thead>
              <tr>
                <th>User</th>
                <th>Role</th>
                <th>Joined</th>
                <th>Status</th>
                <th class="text-right">Action</th>
              </tr>
            </thead>
            <tbody>
              <tr *ngFor="let u of profiles">
                <td>
                  <p class="font-semibold text-brand-navy">{{ u.full_name || '—' }}</p>
                  <p class="text-xs text-slate-500">{{ u.email }}</p>
                </td>
                <td>
                  <app-badge [variant]="u.role === 'super_admin' ? 'rose' : u.role === 'business_owner' ? 'indigo' : 'cyan'">
                    {{ u.role }}
                  </app-badge>
                </td>
                <td class="text-xs text-slate-500">{{ fmt(u.created_at) }}</td>
                <td>
                  <app-badge [variant]="u.is_active ? 'emerald' : 'rose'" [dot]="true">
                    {{ u.is_active ? 'Active' : 'Suspended' }}
                  </app-badge>
                </td>
                <td class="text-right">
                  <button
                    *ngIf="u.role !== 'super_admin'"
                    type="button"
                    (click)="toggleUser(u)"
                    class="ll-btn-secondary text-xs px-3 py-1.5"
                  >
                    {{ u.is_active ? 'Suspend' : 'Restore' }}
                  </button>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </ng-container>

      <!-- Business Details Modal -->
      <app-modal
        [open]="!!selectedBusiness"
        [title]="selectedBusiness?.name || 'Business Details'"
        [subtitle]="selectedBusiness?.category"
        [hasFooter]="false"
        (closed)="selectedBusiness = null"
      >
        <div *ngIf="selectedBusiness" class="space-y-3 text-sm">
          <div class="grid grid-cols-2 gap-3">
            <div class="p-3 rounded-xl bg-slate-50"><p class="text-[11px] uppercase text-slate-400 font-semibold">Owner</p><p class="font-semibold mt-0.5">{{ selectedBusiness.owner_name }}</p></div>
            <div class="p-3 rounded-xl bg-slate-50"><p class="text-[11px] uppercase text-slate-400 font-semibold">Phone</p><p class="font-mono font-semibold mt-0.5">{{ selectedBusiness.phone }}</p></div>
            <div class="p-3 rounded-xl bg-slate-50 col-span-2"><p class="text-[11px] uppercase text-slate-400 font-semibold">Email</p><p class="font-semibold mt-0.5">{{ selectedBusiness.email }}</p></div>
            <div class="p-3 rounded-xl bg-slate-50 col-span-2"><p class="text-[11px] uppercase text-slate-400 font-semibold">Address</p><p class="font-semibold mt-0.5">{{ selectedBusiness.address || '—' }}</p></div>
          </div>
        </div>
      </app-modal>
    </div>
  `
})
export class AdminDashboardComponent implements OnInit {
  loading = true;
  activeTab: 'businesses' | 'users' = 'businesses';
  stats: PlatformStats = {
    total_businesses: 0,
    active_businesses: 0,
    total_customers: 0,
    total_staff: 0,
    total_transactions: 0,
    total_rewards_redeemed: 0
  };
  businesses: Business[] = [];
  profiles: Profile[] = [];
  selectedBusiness: Business | null = null;

  constructor(
    private readonly admin: AdminService,
    private readonly confirm: ConfirmService,
    private readonly toast: ToastService
  ) {}

  async ngOnInit(): Promise<void> {
    await this.load();
  }

  private async load(): Promise<void> {
    this.loading = true;
    try {
      const [statsRes, bizRes, usersRes] = await Promise.all([
        this.admin.getPlatformStats(),
        this.admin.getAllBusinesses(),
        this.admin.getAllProfiles()
      ]);
      if (statsRes.error) {
        this.toast.error('Access restricted', statsRes.error);
      }
      if (statsRes.data) this.stats = statsRes.data;
      this.businesses = bizRes.data ?? [];
      this.profiles = usersRes.data ?? [];
    } finally {
      this.loading = false;
    }
  }

  async toggleBusiness(b: Business): Promise<void> {
    const next = !b.is_active;
    const ok = await this.confirm.confirm({
      title: next ? 'Activate business?' : 'Disable business?',
      message: next
        ? `${b.name} will be restored and staff can resume stamping.`
        : `${b.name}'s QR registration and staff stamping will be immediately blocked.`,
      confirmLabel: next ? 'Activate' : 'Disable',
      variant: next ? 'success' : 'danger'
    });
    if (!ok) return;
    const res = await this.admin.setBusinessActive(b.id, next);
    if (res.error) {
      this.toast.error('Update failed', res.error);
      return;
    }
    this.toast.success(next ? 'Business activated' : 'Business disabled');
    await this.load();
  }

  async toggleUser(u: Profile): Promise<void> {
    const next = !u.is_active;
    const res = await this.admin.setUserActive(u.id, next);
    if (res.error) {
      this.toast.error('Update failed', res.error);
      return;
    }
    this.toast.success(next ? 'User restored' : 'User suspended');
    await this.load();
  }

  fmt(iso: string): string {
    return formatShortDate(iso);
  }
}
