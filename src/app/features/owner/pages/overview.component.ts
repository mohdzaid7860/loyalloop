import { CommonModule } from '@angular/common';
import { AfterViewInit, Component, ElementRef, NgZone, OnDestroy, OnInit, ViewChild } from '@angular/core';
import { RouterModule } from '@angular/router';
import {
  CategoryScale,
  Chart,
  Filler,
  Legend,
  LinearScale,
  LineController,
  LineElement,
  PointElement,
  Tooltip
} from 'chart.js';
import { LucideAngularModule } from 'lucide-angular';
import {
  Business,
  Customer,
  DashboardStats,
  LoyaltyProgram,
  LoyaltyTransaction,
  QrToken
} from '../../../core/models/domain.models';
import { AuthService } from '../../../core/services/auth.service';
import { LoyaltyService } from '../../../core/services/loyalty.service';
import { buildAppUrl } from '../../../core/utils/app-url';
import { formatRelativeTime, getInitials } from '../../../core/utils/formatters';
import { BadgeComponent } from '../../../shared/components/badge.component';
import { EmptyStateComponent } from '../../../shared/components/empty-state.component';
import { LoyaltyCardPreviewComponent } from '../../../shared/components/loyalty-card-preview.component';
import { QrDisplayComponent } from '../../../shared/components/qr-display.component';
import { SkeletonComponent } from '../../../shared/components/skeleton.component';
import { StatCardComponent } from '../../../shared/components/stat-card.component';

Chart.register(LineController, LineElement, PointElement, LinearScale, CategoryScale, Tooltip, Filler, Legend);

@Component({
  selector: 'app-owner-overview',
  standalone: true,
  imports: [
    CommonModule,
    RouterModule,
    LucideAngularModule,
    StatCardComponent,
    SkeletonComponent,
    EmptyStateComponent,
    BadgeComponent,
    LoyaltyCardPreviewComponent,
    QrDisplayComponent
  ],
  template: `
    <div class="space-y-6">
      <!-- Page Header -->
      <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 class="text-2xl sm:text-3xl font-extrabold font-display text-brand-navy">
            Dashboard Overview
          </h1>
          <p class="text-sm text-slate-500 mt-0.5">
            Track customer visits, stamp issuance, and reward redemptions in real time.
          </p>
        </div>

        <div class="flex flex-wrap items-center gap-2.5">
          <a routerLink="/dashboard/qr-codes" class="ll-btn-secondary text-xs sm:text-sm">
            <lucide-icon name="qr-code" class="h-4 w-4 text-brand-indigo"></lucide-icon>
            <span>Download QR</span>
          </a>
          <a routerLink="/staff" class="ll-btn-primary text-xs sm:text-sm">
            <lucide-icon name="scan-line" class="h-4 w-4"></lucide-icon>
            <span>Scan Customer</span>
          </a>
        </div>
      </div>

      <!-- Loading Skeletons -->
      <div *ngIf="loading" class="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
        <app-skeleton variant="card" *ngFor="let i of [1,2,3,4,5,6]"></app-skeleton>
      </div>

      <!-- Summary KPI Cards -->
      <div *ngIf="!loading" class="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
        <app-stat-card label="Total Customers" [value]="stats.totalCustomers" icon="users" tone="indigo" subtitle="Registered members"></app-stat-card>
        <app-stat-card label="Total Visits" [value]="stats.totalVisits" icon="scissors" tone="violet" subtitle="Paid + reward visits"></app-stat-card>
        <app-stat-card label="Stamps Issued" [value]="stats.totalStampsIssued" icon="check-circle-2" tone="cyan" subtitle="Verified server-side"></app-stat-card>
        <app-stat-card label="Rewards Unlocked" [value]="stats.rewardsUnlocked" icon="gift" tone="amber" subtitle="Earned 5-stamp rewards"></app-stat-card>
        <app-stat-card label="Rewards Redeemed" [value]="stats.rewardsRedeemed" icon="award" tone="emerald" subtitle="Free haircuts claimed"></app-stat-card>
        <app-stat-card label="Returning Customers" [value]="stats.returningCustomers" icon="repeat" tone="rose" subtitle="2+ recorded visits"></app-stat-card>
      </div>

      <!-- Chart + Quick Card Preview -->
      <div class="grid lg:grid-cols-12 gap-6">
        <div class="lg:col-span-7 ll-card p-6">
          <div class="flex items-center justify-between mb-4">
            <div>
              <h2 class="text-base font-bold text-brand-navy">Customer Growth</h2>
              <p class="text-xs text-slate-500">New registrations over the last 6 months</p>
            </div>
            <app-badge variant="indigo" [dot]="true">Live Data</app-badge>
          </div>
          <div class="h-64 relative">
            <canvas #growthCanvas></canvas>
          </div>
        </div>

        <div class="lg:col-span-5 ll-card p-6 flex flex-col justify-between gap-4">
          <div class="flex items-center justify-between">
            <h2 class="text-base font-bold text-brand-navy">Active Loyalty Card</h2>
            <a routerLink="/dashboard/programs" class="text-xs font-semibold text-brand-indigo hover:underline">Customize</a>
          </div>
          <app-loyalty-card-preview
            [businessName]="business?.name || 'Your Salon'"
            [programName]="program?.name || 'Haircut Rewards Club'"
            [logoUrl]="business?.logo_url || null"
            customerName="Sample Member"
            customerCode="LL-MEMBER"
            [currentStamps]="3"
            [requiredStamps]="program?.required_stamps || 5"
            [rewardDescription]="program?.reward_description || 'Your next haircut is FREE.'"
            [theme]="program?.card_theme || business?.card_theme || 'indigo_wave'"
          ></app-loyalty-card-preview>
        </div>
      </div>

      <!-- Bottom Grid: Recent Activity + Top Customers + Quick QR -->
      <div class="grid lg:grid-cols-12 gap-6">
        <!-- Recent Stamp Transactions -->
        <div class="lg:col-span-5 ll-card p-6">
          <div class="flex items-center justify-between mb-4">
            <h2 class="text-base font-bold text-brand-navy">Recent Stamp Activity</h2>
            <a routerLink="/dashboard/transactions" class="text-xs font-semibold text-brand-indigo hover:underline">View all</a>
          </div>

          <app-empty-state
            *ngIf="!loading && recentTx.length === 0"
            icon="history"
            title="No transactions yet"
            description="When staff scan customer cards and issue stamps, transactions will appear here."
          ></app-empty-state>

          <div *ngIf="recentTx.length > 0" class="divide-y divide-slate-100">
            <div *ngFor="let tx of recentTx" class="py-3 flex items-center justify-between gap-3">
              <div class="flex items-center gap-3 min-w-0">
                <div
                  class="h-9 w-9 rounded-xl flex items-center justify-center shrink-0"
                  [ngClass]="tx.type === 'reward_redeemed' ? 'bg-emerald-50 text-emerald-600' : tx.type === 'reward_unlocked' ? 'bg-amber-50 text-amber-600' : 'bg-indigo-50 text-brand-indigo'"
                >
                  <lucide-icon [name]="tx.type === 'stamp_issued' ? 'plus' : 'gift'" class="h-4 w-4"></lucide-icon>
                </div>
                <div class="min-w-0">
                  <p class="text-sm font-semibold text-brand-navy truncate">{{ tx.customer_name }}</p>
                  <p class="text-xs text-slate-500 truncate">{{ tx.note || tx.type.replace('_', ' ') }}</p>
                </div>
              </div>
              <div class="text-right shrink-0">
                <app-badge [variant]="tx.type === 'reward_redeemed' ? 'emerald' : tx.type === 'reward_unlocked' ? 'amber' : 'indigo'">
                  {{ tx.previous_stamps }} → {{ tx.new_stamps }}
                </app-badge>
                <p class="text-[11px] text-slate-400 mt-1">{{ relTime(tx.created_at) }}</p>
              </div>
            </div>
          </div>
        </div>

        <!-- Top Customers -->
        <div class="lg:col-span-4 ll-card p-6">
          <div class="flex items-center justify-between mb-4">
            <h2 class="text-base font-bold text-brand-navy">Top Customers</h2>
            <a routerLink="/dashboard/customers" class="text-xs font-semibold text-brand-indigo hover:underline">Manage</a>
          </div>

          <app-empty-state
            *ngIf="!loading && topCustomers.length === 0"
            icon="users"
            title="No customers yet"
            description="Share your counter QR code to welcome your first loyalty members."
          ></app-empty-state>

          <div *ngIf="topCustomers.length > 0" class="space-y-3">
            <a
              *ngFor="let c of topCustomers"
              [routerLink]="['/dashboard/customers', c.id]"
              class="flex items-center justify-between gap-3 p-2.5 rounded-xl hover:bg-slate-50 transition-colors"
            >
              <div class="flex items-center gap-3 min-w-0">
                <div class="h-9 w-9 rounded-full bg-gradient-to-br from-brand-indigo/15 to-brand-violet/20 text-brand-indigo font-bold text-xs flex items-center justify-center shrink-0">
                  {{ initials(c.full_name) }}
                </div>
                <div class="min-w-0">
                  <p class="text-sm font-semibold text-brand-navy truncate">{{ c.full_name }}</p>
                  <p class="text-xs text-slate-500">{{ c.card?.total_visits || 0 }} visits</p>
                </div>
              </div>
              <app-badge [variant]="c.card?.status === 'reward_unlocked' ? 'emerald' : 'slate'">
                {{ c.card?.current_stamps || 0 }}/{{ program?.required_stamps || 5 }}
              </app-badge>
            </a>
          </div>
        </div>

        <!-- Quick QR Download -->
        <div class="lg:col-span-3 ll-card p-6 text-center flex flex-col items-center justify-between">
          <div>
            <h2 class="text-base font-bold text-brand-navy">Counter Join QR</h2>
            <p class="text-xs text-slate-500 mt-1">Print &amp; place at reception</p>
          </div>

          <div *ngIf="joinUrl" class="my-4">
            <app-qr-display
              [value]="joinUrl"
              [size]="145"
              [logoUrl]="business?.logo_url || null"
              [filename]="'loyalloop-join-qr'"
              [showActions]="false"
            ></app-qr-display>
          </div>

          <div *ngIf="!joinUrl" class="my-6 text-xs text-slate-400">
            Connect Supabase &amp; complete onboarding to generate your live QR code.
          </div>

          <a routerLink="/dashboard/qr-codes" class="ll-btn-secondary w-full text-xs">
            <lucide-icon name="printer" class="h-4 w-4"></lucide-icon>
            <span>Open QR Studio</span>
          </a>
        </div>
      </div>
    </div>
  `
})
export class OverviewComponent implements OnInit, AfterViewInit, OnDestroy {
  @ViewChild('growthCanvas') growthCanvas?: ElementRef<HTMLCanvasElement>;

  loading = true;
  business: Business | null = null;
  program: LoyaltyProgram | null = null;
  qrToken: QrToken | null = null;
  stats: DashboardStats = {
    totalCustomers: 0,
    totalVisits: 0,
    totalStampsIssued: 0,
    rewardsUnlocked: 0,
    rewardsRedeemed: 0,
    returningCustomers: 0
  };
  recentTx: LoyaltyTransaction[] = [];
  topCustomers: Customer[] = [];
  allCustomers: Customer[] = [];

  private chart?: Chart;

  constructor(
    private readonly auth: AuthService,
    private readonly loyalty: LoyaltyService,
    private readonly ngZone: NgZone
  ) {}

  get joinUrl(): string {
    return this.qrToken ? buildAppUrl(`/join/${this.qrToken.public_token}`) : '';
  }

  async ngOnInit(): Promise<void> {
    try {
      await this.auth.ensureInitialized();
      this.business = this.auth.activeBusiness ?? (await this.auth.refreshActiveBusiness());
      if (!this.business) {
        return;
      }

      const [statsRes, progRes, qrRes, txRes, custRes] = await Promise.all([
        this.loyalty.getDashboardStats(this.business.id),
        this.loyalty.getActiveProgram(this.business.id),
        this.loyalty.getBusinessRegistrationQr(this.business.id),
        this.loyalty.getTransactions(this.business.id, 6),
        this.loyalty.getCustomers(this.business.id)
      ]);

      if (statsRes.data) this.stats = statsRes.data;
      if (progRes.data) this.program = progRes.data;
      if (qrRes.data) this.qrToken = qrRes.data;
      if (txRes.data) this.recentTx = txRes.data;
      if (custRes.data) {
        this.allCustomers = custRes.data;
        this.topCustomers = [...custRes.data]
          .sort((a, b) => (b.card?.total_visits || 0) - (a.card?.total_visits || 0))
          .slice(0, 5);
      }
    } finally {
      this.loading = false;
      setTimeout(() => this.renderChart(), 50);
    }
  }

  ngAfterViewInit(): void {
    if (!this.loading) {
      this.renderChart();
    }
  }

  ngOnDestroy(): void {
    this.chart?.destroy();
  }

  private renderChart(): void {
    const canvas = this.growthCanvas?.nativeElement;
    if (!canvas) return;
    this.chart?.destroy();

    const labels: string[] = [];
    const counts: number[] = [];
    const now = new Date();

    for (let i = 5; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      labels.push(d.toLocaleDateString(undefined, { month: 'short' }));
      const monthCount = this.allCustomers.filter(c => {
        const cd = new Date(c.created_at);
        return cd.getFullYear() === d.getFullYear() && cd.getMonth() === d.getMonth();
      }).length;
      counts.push(monthCount);
    }

    // Run Chart.js outside Angular zone to prevent ResizeObserver / rAF change-detection loops
    this.ngZone.runOutsideAngular(() => {
      this.chart = new Chart(canvas, {
        type: 'line',
        data: {
          labels,
          datasets: [
            {
              label: 'New Customers',
              data: counts,
              borderColor: '#5145CD',
              backgroundColor: 'rgba(81, 69, 205, 0.12)',
              borderWidth: 3,
              fill: true,
              tension: 0.35,
              pointRadius: 4,
              pointBackgroundColor: '#5145CD',
              pointBorderColor: '#FFFFFF',
              pointBorderWidth: 2
            }
          ]
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          animation: { duration: 400 },
          plugins: {
            legend: { display: false }
          },
          scales: {
            y: {
              beginAtZero: true,
              ticks: { precision: 0, color: '#64748B' },
              grid: { color: 'rgba(148,163,184,0.15)' }
            },
            x: {
              ticks: { color: '#64748B' },
              grid: { display: false }
            }
          }
        }
      });
    });
  }

  relTime(iso: string): string {
    return formatRelativeTime(iso);
  }

  initials(name: string): string {
    return getInitials(name);
  }
}
