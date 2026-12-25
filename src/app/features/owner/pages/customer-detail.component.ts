import { CommonModule } from '@angular/common';
import { Component, OnInit } from '@angular/core';
import { ActivatedRoute, RouterModule } from '@angular/router';
import { LucideAngularModule } from 'lucide-angular';
import {
  Business,
  Customer,
  LoyaltyProgram,
  LoyaltyTransaction,
  Reward
} from '../../../core/models/domain.models';
import { AuthService } from '../../../core/services/auth.service';
import { ConfirmService } from '../../../core/services/confirm.service';
import { LoyaltyService } from '../../../core/services/loyalty.service';
import { ToastService } from '../../../core/services/toast.service';
import { buildAppUrl } from '../../../core/utils/app-url';
import { formatDateTime } from '../../../core/utils/formatters';
import { BadgeComponent } from '../../../shared/components/badge.component';
import { EmptyStateComponent } from '../../../shared/components/empty-state.component';
import { LoyaltyCardPreviewComponent } from '../../../shared/components/loyalty-card-preview.component';
import { SkeletonComponent } from '../../../shared/components/skeleton.component';

@Component({
  selector: 'app-owner-customer-detail',
  standalone: true,
  imports: [
    CommonModule,
    RouterModule,
    LucideAngularModule,
    BadgeComponent,
    EmptyStateComponent,
    LoyaltyCardPreviewComponent,
    SkeletonComponent
  ],
  template: `
    <div class="space-y-6">
      <div class="flex flex-wrap items-center justify-between gap-3">
        <a routerLink="/dashboard/customers" class="ll-btn-ghost text-sm px-2">
          <lucide-icon name="arrow-left" class="h-4 w-4"></lucide-icon>
          <span>Back to Customers</span>
        </a>
        <div *ngIf="cardUrl" class="flex items-center gap-2">
          <button type="button" (click)="copyCardLink()" class="ll-btn-secondary text-xs">
            <lucide-icon name="copy" class="h-3.5 w-3.5"></lucide-icon>
            <span>Copy Card Link</span>
          </button>
          <a [href]="cardUrl" target="_blank" class="ll-btn-secondary text-xs">
            <lucide-icon name="external-link" class="h-3.5 w-3.5"></lucide-icon>
            <span>Open Card</span>
          </a>
        </div>
      </div>

      <app-skeleton *ngIf="loading" variant="card"></app-skeleton>

      <div *ngIf="!loading && customer" class="grid lg:grid-cols-12 gap-6 items-start">
        <!-- Left Card Preview + Actions -->
        <div class="lg:col-span-5 space-y-4">
          <app-loyalty-card-preview
            [businessName]="business?.name || 'Your Salon'"
            [programName]="program?.name || 'Haircut Rewards Club'"
            [logoUrl]="business?.logo_url || null"
            [customerName]="customer.full_name"
            [customerCode]="customer.customer_code"
            [currentStamps]="customer.card?.current_stamps || 0"
            [requiredStamps]="program?.required_stamps || 5"
            [rewardDescription]="program?.reward_description || 'Your next haircut is FREE.'"
            [theme]="program?.card_theme || business?.card_theme || 'indigo_wave'"
            [cycleNumber]="customer.card?.cycle_number || 1"
            [showQr]="!!cardUrl"
            [qrValue]="cardUrl"
          ></app-loyalty-card-preview>

          <div class="ll-card p-4 space-y-2.5">
            <button
              *ngIf="customer.active_reward"
              type="button"
              (click)="redeem()"
              [disabled]="acting"
              class="ll-btn-success w-full py-3"
            >
              <lucide-icon name="gift" class="h-4 w-4"></lucide-icon>
              <span>{{ acting ? 'Processing...' : 'Redeem Free Haircut & Reset Cycle' }}</span>
            </button>

            <button
              *ngIf="!customer.active_reward"
              type="button"
              (click)="addStamp()"
              [disabled]="acting"
              class="ll-btn-primary w-full py-3"
            >
              <lucide-icon name="plus" class="h-4 w-4"></lucide-icon>
              <span>{{ acting ? 'Issuing Stamp...' : 'Issue +1 Stamp (Paid Haircut)' }}</span>
            </button>
          </div>
        </div>

        <!-- Right Details & History -->
        <div class="lg:col-span-7 space-y-6">
          <div class="ll-card p-6">
            <h2 class="text-lg font-bold text-brand-navy">{{ customer.full_name }}</h2>
            <p class="font-mono text-xs text-slate-400 mt-0.5">{{ customer.customer_code }}</p>

            <div class="mt-5 grid sm:grid-cols-2 gap-4 text-sm">
              <div class="p-3 rounded-xl bg-slate-50">
                <p class="text-[11px] font-semibold uppercase tracking-wider text-slate-400">Mobile</p>
                <p class="mt-1 font-mono font-semibold text-brand-navy">{{ customer.mobile_raw }}</p>
              </div>
              <div class="p-3 rounded-xl bg-slate-50">
                <p class="text-[11px] font-semibold uppercase tracking-wider text-slate-400">Email</p>
                <p class="mt-1 font-semibold text-brand-navy truncate">{{ customer.email || 'Not provided' }}</p>
              </div>
              <div class="p-3 rounded-xl bg-slate-50">
                <p class="text-[11px] font-semibold uppercase tracking-wider text-slate-400">Total Visits</p>
                <p class="mt-1 font-bold text-brand-navy">{{ customer.card?.total_visits || 0 }}</p>
              </div>
              <div class="p-3 rounded-xl bg-slate-50">
                <p class="text-[11px] font-semibold uppercase tracking-wider text-slate-400">Lifetime Rewards</p>
                <p class="mt-1 font-bold text-emerald-600">{{ customer.card?.rewards_redeemed || 0 }} redeemed</p>
              </div>
            </div>
          </div>

          <!-- Visit & Stamp History -->
          <div class="ll-card p-6">
            <h3 class="text-base font-bold text-brand-navy mb-4">Transaction History</h3>
            <app-empty-state
              *ngIf="transactions.length === 0"
              icon="history"
              title="No visits recorded"
              description="Issue the first stamp once the customer completes a paid haircut."
            ></app-empty-state>

            <div *ngIf="transactions.length > 0" class="divide-y divide-slate-100">
              <div *ngFor="let tx of transactions" class="py-3 flex items-center justify-between gap-3">
                <div>
                  <p class="text-sm font-semibold text-brand-navy capitalize">{{ tx.type.replace('_', ' ') }}</p>
                  <p class="text-xs text-slate-500">{{ tx.note || '—' }} • {{ fmtDate(tx.created_at) }}</p>
                </div>
                <app-badge [variant]="tx.type === 'reward_redeemed' ? 'emerald' : tx.type === 'reward_unlocked' ? 'amber' : 'indigo'">
                  {{ tx.previous_stamps }} → {{ tx.new_stamps }}
                </app-badge>
              </div>
            </div>
          </div>

          <!-- Reward Redemptions -->
          <div class="ll-card p-6" *ngIf="rewards.length > 0">
            <h3 class="text-base font-bold text-brand-navy mb-4">Rewards History</h3>
            <div class="divide-y divide-slate-100">
              <div *ngFor="let r of rewards" class="py-3 flex items-center justify-between gap-3">
                <div>
                  <p class="text-sm font-semibold text-brand-navy">{{ r.title }} (Cycle {{ r.cycle_number }})</p>
                  <p class="text-xs text-slate-500">Unlocked {{ fmtDate(r.unlocked_at) }}</p>
                </div>
                <app-badge [variant]="r.status === 'unlocked' ? 'amber' : r.status === 'redeemed' ? 'emerald' : 'slate'">
                  {{ r.status }}
                </app-badge>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  `
})
export class CustomerDetailComponent implements OnInit {
  loading = true;
  acting = false;
  business: Business | null = null;
  program: LoyaltyProgram | null = null;
  customer: Customer | null = null;
  transactions: LoyaltyTransaction[] = [];
  rewards: Reward[] = [];

  constructor(
    private readonly route: ActivatedRoute,
    private readonly auth: AuthService,
    private readonly loyalty: LoyaltyService,
    private readonly confirm: ConfirmService,
    private readonly toast: ToastService
  ) {}

  get cardUrl(): string {
    return this.customer?.card_token ? buildAppUrl(`/card/${this.customer.card_token}`) : '';
  }

  async ngOnInit(): Promise<void> {
    await this.load();
  }

  private async load(): Promise<void> {
    this.loading = true;
    try {
      await this.auth.ensureInitialized();
      this.business = this.auth.activeBusiness ?? (await this.auth.refreshActiveBusiness());
      const customerId = this.route.snapshot.paramMap.get('id');
      if (!this.business || !customerId) {
        return;
      }

      const [detailRes, progRes] = await Promise.all([
        this.loyalty.getCustomerDetail(this.business.id, customerId),
        this.loyalty.getActiveProgram(this.business.id)
      ]);

      if (detailRes.error) {
        this.toast.error('Failed to load customer', detailRes.error);
      }
      if (detailRes.data) {
        this.customer = detailRes.data.customer;
        this.transactions = detailRes.data.transactions;
        this.rewards = detailRes.data.rewards;
      }
      this.program = progRes.data ?? null;
    } finally {
      this.loading = false;
    }
  }

  async addStamp(): Promise<void> {
    if (!this.customer) return;
    const ok = await this.confirm.confirm({
      title: 'Issue 1 Stamp?',
      message: `Confirm that ${this.customer.full_name} completed a paid haircut and should receive 1 loyalty stamp.`,
      confirmLabel: 'Issue Stamp'
    });
    if (!ok) return;

    this.acting = true;
    const res = await this.loyalty.issueStamp(this.customer.id);
    this.acting = false;
    if (res.error) {
      this.toast.error('Could not issue stamp', res.error);
      return;
    }
    this.toast.success(res.data?.reward_unlocked ? 'Reward Unlocked!' : 'Stamp Added', res.data?.message);
    await this.load();
  }

  async redeem(): Promise<void> {
    if (!this.customer?.active_reward) return;
    const ok = await this.confirm.confirm({
      title: 'Redeem Free Haircut?',
      message: `This marks ${this.customer.full_name}'s reward as redeemed, awards 0 stamps, and resets their card to 0 for the next cycle.`,
      confirmLabel: 'Redeem Reward',
      variant: 'success'
    });
    if (!ok) return;

    this.acting = true;
    const res = await this.loyalty.redeemReward(this.customer.active_reward.id);
    this.acting = false;
    if (res.error) {
      this.toast.error('Redemption failed', res.error);
      return;
    }
    this.toast.success('Reward Redeemed', res.data?.message);
    await this.load();
  }

  async copyCardLink(): Promise<void> {
    if (!this.cardUrl) return;
    await navigator.clipboard.writeText(this.cardUrl);
    this.toast.success('Link copied', 'Share this secure card link with your customer.');
  }

  fmtDate(iso: string): string {
    return formatDateTime(iso);
  }
}
