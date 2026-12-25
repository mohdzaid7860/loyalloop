import { CommonModule } from '@angular/common';
import { Component, OnInit } from '@angular/core';
import { LucideAngularModule } from 'lucide-angular';
import { Reward } from '../../../core/models/domain.models';
import { AuthService } from '../../../core/services/auth.service';
import { ConfirmService } from '../../../core/services/confirm.service';
import { LoyaltyService } from '../../../core/services/loyalty.service';
import { ToastService } from '../../../core/services/toast.service';
import { formatDateTime } from '../../../core/utils/formatters';
import { BadgeComponent } from '../../../shared/components/badge.component';
import { EmptyStateComponent } from '../../../shared/components/empty-state.component';
import { SkeletonComponent } from '../../../shared/components/skeleton.component';

@Component({
  selector: 'app-owner-rewards',
  standalone: true,
  imports: [CommonModule, LucideAngularModule, BadgeComponent, EmptyStateComponent, SkeletonComponent],
  template: `
    <div class="space-y-6">
      <div>
        <h1 class="text-2xl font-extrabold font-display text-brand-navy">Rewards Center</h1>
        <p class="text-sm text-slate-500 mt-0.5">Manage unlocked rewards waiting to be redeemed and view redemption history.</p>
      </div>

      <!-- Tabs -->
      <div class="inline-flex rounded-2xl bg-white p-1.5 border border-slate-200/80 shadow-sm">
        <button
          *ngFor="let t of tabs"
          type="button"
          (click)="activeTab = t.id"
          class="px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold transition-all"
          [ngClass]="activeTab === t.id ? 'bg-brand-indigo text-white shadow-sm' : 'text-slate-600 hover:text-brand-navy'"
        >
          {{ t.label }} ({{ countFor(t.id) }})
        </button>
      </div>

      <app-skeleton *ngIf="loading" variant="table"></app-skeleton>

      <app-empty-state
        *ngIf="!loading && filtered.length === 0"
        icon="gift"
        title="No rewards in this tab"
        description="Once customers collect 5 stamps, their unlocked free haircut rewards appear here."
      ></app-empty-state>

      <div *ngIf="!loading && filtered.length > 0" class="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
        <div *ngFor="let r of filtered" class="ll-card p-5 flex flex-col justify-between gap-4">
          <div class="space-y-2">
            <div class="flex items-start justify-between gap-2">
              <div class="h-10 w-10 rounded-xl flex items-center justify-center" [ngClass]="r.status === 'unlocked' ? 'bg-amber-50 text-amber-600' : 'bg-emerald-50 text-emerald-600'">
                <lucide-icon name="gift" class="h-5 w-5"></lucide-icon>
              </div>
              <app-badge [variant]="r.status === 'unlocked' ? 'amber' : r.status === 'redeemed' ? 'emerald' : 'slate'">
                {{ r.status }}
              </app-badge>
            </div>
            <h3 class="font-bold text-brand-navy">{{ r.title }}</h3>
            <p class="text-xs text-slate-600">{{ r.customer_name }} <span class="font-mono text-slate-400">({{ r.customer_code }})</span></p>
            <p class="text-[11px] text-slate-400">Cycle #{{ r.cycle_number }} • Unlocked {{ fmt(r.unlocked_at) }}</p>
          </div>

          <button
            *ngIf="r.status === 'unlocked'"
            type="button"
            (click)="redeem(r)"
            class="ll-btn-success w-full text-xs py-2.5"
          >
            <lucide-icon name="check" class="h-4 w-4"></lucide-icon>
            <span>Redeem Free Reward</span>
          </button>

          <p *ngIf="r.status === 'redeemed'" class="text-[11px] text-emerald-600 font-semibold">
            Redeemed {{ fmt(r.redeemed_at) }}
          </p>
        </div>
      </div>
    </div>
  `
})
export class RewardsComponent implements OnInit {
  loading = true;
  activeTab: 'unlocked' | 'redeemed' | 'expired' = 'unlocked';
  tabs: Array<{ id: 'unlocked' | 'redeemed' | 'expired'; label: string }> = [
    { id: 'unlocked', label: 'Ready to Redeem' },
    { id: 'redeemed', label: 'Redeemed' },
    { id: 'expired', label: 'Expired' }
  ];
  rewards: Reward[] = [];

  constructor(
    private readonly auth: AuthService,
    private readonly loyalty: LoyaltyService,
    private readonly confirm: ConfirmService,
    private readonly toast: ToastService
  ) {}

  get filtered(): Reward[] {
    return this.rewards.filter(r => r.status === this.activeTab);
  }

  countFor(status: string): number {
    return this.rewards.filter(r => r.status === status).length;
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
      const res = await this.loyalty.getRewards(biz.id);
      if (res.error) this.toast.error('Failed to load rewards', res.error);
      this.rewards = res.data ?? [];
    } finally {
      this.loading = false;
    }
  }

  async redeem(reward: Reward): Promise<void> {
    const ok = await this.confirm.confirm({
      title: 'Redeem Reward?',
      message: `Redeem ${reward.title} for ${reward.customer_name}? Their card will reset to 0 stamps for the next cycle (0 stamps awarded for this free visit).`,
      confirmLabel: 'Confirm Redemption',
      variant: 'success'
    });
    if (!ok) return;

    const res = await this.loyalty.redeemReward(reward.id);
    if (res.error) {
      this.toast.error('Redemption failed', res.error);
      return;
    }
    this.toast.success('Reward redeemed!', res.data?.message);
    await this.load();
  }

  fmt(iso?: string | null): string {
    return formatDateTime(iso);
  }
}
