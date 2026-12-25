import { CommonModule } from '@angular/common';
import { Component, OnInit } from '@angular/core';
import { ActivatedRoute, RouterModule } from '@angular/router';
import { LucideAngularModule } from 'lucide-angular';
import { CustomerCardView } from '../../core/models/domain.models';
import { LoyaltyService } from '../../core/services/loyalty.service';
import { SupabaseService } from '../../core/services/supabase.service';
import { ToastService } from '../../core/services/toast.service';
import { buildAppUrl } from '../../core/utils/app-url';
import { formatDateTime } from '../../core/utils/formatters';
import { BadgeComponent } from '../../shared/components/badge.component';
import { BrandLogoComponent } from '../../shared/components/brand-logo.component';
import { LoyaltyCardPreviewComponent } from '../../shared/components/loyalty-card-preview.component';
import { SkeletonComponent } from '../../shared/components/skeleton.component';

@Component({
  selector: 'app-customer-card',
  standalone: true,
  imports: [
    CommonModule,
    RouterModule,
    LucideAngularModule,
    BadgeComponent,
    BrandLogoComponent,
    LoyaltyCardPreviewComponent,
    SkeletonComponent
  ],
  template: `
    <div class="min-h-screen ll-mesh-bg py-6 px-4 pb-16">
      <div class="max-w-md mx-auto flex flex-col gap-5">
        <!-- Minimal Mobile Header -->
        <header class="flex items-center justify-between gap-3 rounded-2xl bg-white/80 backdrop-blur-md border border-slate-200/70 px-4 py-3 shadow-sm">
          <app-brand-logo size="sm"></app-brand-logo>
          <button
            *ngIf="cardView"
            type="button"
            (click)="refresh()"
            class="ll-btn-secondary text-xs px-3 py-1.5 shrink-0"
          >
            <lucide-icon name="refresh-cw" class="h-3.5 w-3.5" [class.animate-spin]="loading"></lucide-icon>
            <span>Refresh</span>
          </button>
        </header>

        <app-skeleton *ngIf="loading" variant="card"></app-skeleton>

        <!-- Error / Not Found -->
        <div *ngIf="!loading && !cardView" class="ll-card p-8 text-center space-y-4">
          <div class="h-14 w-14 rounded-2xl bg-amber-50 text-amber-600 flex items-center justify-center mx-auto">
            <lucide-icon name="credit-card" class="h-7 w-7"></lucide-icon>
          </div>
          <h1 class="text-xl font-bold text-brand-navy">Loyalty Card Not Found</h1>
          <p class="text-sm text-slate-500">
            {{ errorMessage || 'This loyalty card link is invalid or inactive. Please check with your salon.' }}
          </p>
          <a routerLink="/" class="inline-flex ll-btn-secondary text-sm">Go to LoyalLoop</a>
        </div>

        <!-- Digital Loyalty Card View -->
        <ng-container *ngIf="!loading && cardView">
          <app-loyalty-card-preview
            [businessName]="cardView.business.name"
            [programName]="cardView.program.name"
            [logoUrl]="cardView.business.logo_url"
            [customerName]="cardView.customer_name"
            [customerCode]="cardView.customer_code"
            [currentStamps]="cardView.card.current_stamps"
            [requiredStamps]="cardView.program.required_stamps"
            [rewardDescription]="cardView.program.reward_description"
            [theme]="cardView.program.card_theme || cardView.business.card_theme"
            [cycleNumber]="cardView.card.cycle_number"
            [showQr]="true"
            [qrValue]="cardUrl"
          ></app-loyalty-card-preview>

          <!-- Save Tip -->
          <div class="ll-card p-4 flex items-center justify-between gap-3">
            <div class="min-w-0">
              <p class="text-xs font-bold text-brand-navy">Save this card link</p>
              <p class="text-[11px] text-slate-500">Bookmark this page or copy your private link for quick access.</p>
            </div>
            <button type="button" (click)="copyLink()" class="ll-btn-secondary text-xs px-3 py-2 shrink-0">
              <lucide-icon name="copy" class="h-3.5 w-3.5"></lucide-icon>
              <span>Copy</span>
            </button>
          </div>

          <!-- Stats Row -->
          <div class="grid grid-cols-3 gap-3 text-center">
            <div class="ll-card p-3.5">
              <p class="text-xl font-extrabold font-display text-brand-indigo">{{ cardView.card.total_visits }}</p>
              <p class="text-[11px] text-slate-500">Visits</p>
            </div>
            <div class="ll-card p-3.5">
              <p class="text-xl font-extrabold font-display text-brand-violet">{{ cardView.card.total_stamps_earned }}</p>
              <p class="text-[11px] text-slate-500">Stamps</p>
            </div>
            <div class="ll-card p-3.5">
              <p class="text-xl font-extrabold font-display text-emerald-600">{{ cardView.card.rewards_redeemed }}</p>
              <p class="text-[11px] text-slate-500">Free Cuts</p>
            </div>
          </div>

          <!-- Business Info -->
          <div class="ll-card p-5 space-y-2.5">
            <h2 class="text-sm font-bold text-brand-navy">{{ cardView.business.name }}</h2>
            <p *ngIf="cardView.business.address" class="text-xs text-slate-600 flex items-start gap-2">
              <lucide-icon name="map-pin" class="h-3.5 w-3.5 text-slate-400 mt-0.5 shrink-0"></lucide-icon>
              <span>{{ cardView.business.address }}</span>
            </p>
            <p *ngIf="cardView.business.phone" class="text-xs text-slate-600 flex items-center gap-2">
              <lucide-icon name="phone" class="h-3.5 w-3.5 text-slate-400 shrink-0"></lucide-icon>
              <a [href]="'tel:' + cardView.business.phone" class="hover:text-brand-indigo">{{ cardView.business.phone }}</a>
            </p>
          </div>

          <!-- Transaction History -->
          <div class="ll-card p-5">
            <h2 class="text-sm font-bold text-brand-navy mb-3">Recent Visits &amp; Stamps</h2>
            <p *ngIf="cardView.transactions.length === 0" class="text-xs text-slate-500 text-center py-4">
              Your first stamp will appear here after your next paid haircut!
            </p>
            <div *ngIf="cardView.transactions.length > 0" class="divide-y divide-slate-100">
              <div *ngFor="let tx of cardView.transactions" class="py-2.5 flex items-center justify-between gap-2">
                <div class="min-w-0">
                  <p class="text-xs font-semibold text-brand-navy capitalize">{{ tx.type.replace('_', ' ') }}</p>
                  <p class="text-[11px] text-slate-400 truncate">{{ fmt(tx.created_at) }}</p>
                </div>
                <app-badge [variant]="tx.type === 'reward_redeemed' ? 'emerald' : tx.type === 'reward_unlocked' ? 'amber' : 'indigo'">
                  {{ tx.previous_stamps }} → {{ tx.new_stamps }}
                </app-badge>
              </div>
            </div>
          </div>

          <p class="text-center text-[11px] text-slate-400 flex items-center justify-center gap-1">
            <lucide-icon name="lock" class="h-3 w-3"></lucide-icon>
            <span>Stamps can only be issued by verified salon staff</span>
          </p>
        </ng-container>
      </div>
    </div>
  `
})
export class CustomerCardComponent implements OnInit {
  loading = true;
  token = '';
  errorMessage = '';
  cardView: CustomerCardView | null = null;

  constructor(
    private readonly route: ActivatedRoute,
    private readonly loyalty: LoyaltyService,
    private readonly supabase: SupabaseService,
    private readonly toast: ToastService
  ) {}

  get cardUrl(): string {
    return buildAppUrl(`/card/${this.token}`);
  }

  async ngOnInit(): Promise<void> {
    this.token = this.route.snapshot.paramMap.get('token') ?? '';
    await this.load();
  }

  async refresh(): Promise<void> {
    await this.load();
    if (this.cardView) {
      this.toast.info('Card refreshed');
    }
  }

  private async load(): Promise<void> {
    this.loading = true;
    this.errorMessage = '';
    if (!this.supabase.isConfigured) {
      this.errorMessage = 'Supabase credentials are required to load live customer loyalty cards.';
      this.loading = false;
      return;
    }
    const res = await this.loyalty.getCustomerCardByToken(this.token);
    if (res.error) {
      this.errorMessage = res.error;
    } else {
      this.cardView = res.data;
    }
    this.loading = false;
  }

  async copyLink(): Promise<void> {
    await navigator.clipboard.writeText(this.cardUrl);
    this.toast.success('Copied!', 'Your loyalty card link is on your clipboard.');
  }

  fmt(iso: string): string {
    return formatDateTime(iso);
  }
}
