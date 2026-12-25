import { CommonModule } from '@angular/common';
import { Component, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { LucideAngularModule } from 'lucide-angular';
import { LoyaltyTransaction } from '../../../core/models/domain.models';
import { AuthService } from '../../../core/services/auth.service';
import { LoyaltyService } from '../../../core/services/loyalty.service';
import { formatDateTime } from '../../../core/utils/formatters';
import { BadgeComponent } from '../../../shared/components/badge.component';
import { EmptyStateComponent } from '../../../shared/components/empty-state.component';
import { SkeletonComponent } from '../../../shared/components/skeleton.component';

@Component({
  selector: 'app-owner-transactions',
  standalone: true,
  imports: [CommonModule, FormsModule, LucideAngularModule, BadgeComponent, EmptyStateComponent, SkeletonComponent],
  template: `
    <div class="space-y-6">
      <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 class="text-2xl font-extrabold font-display text-brand-navy">Transactions Ledger</h1>
          <p class="text-sm text-slate-500 mt-0.5">Immutable audit trail of every stamp issued, reward unlocked, and redemption.</p>
        </div>
        <select [(ngModel)]="typeFilter" class="ll-input sm:w-52">
          <option value="all">All Types</option>
          <option value="stamp_issued">Stamps Issued</option>
          <option value="reward_unlocked">Rewards Unlocked</option>
          <option value="reward_redeemed">Rewards Redeemed</option>
        </select>
      </div>

      <app-skeleton *ngIf="loading" variant="table"></app-skeleton>

      <app-empty-state
        *ngIf="!loading && filtered.length === 0"
        icon="history"
        title="No transactions found"
        description="Every stamp and reward redemption recorded by your team appears here permanently."
      ></app-empty-state>

      <div *ngIf="!loading && filtered.length > 0" class="ll-table-wrap">
        <table class="ll-table">
          <thead>
            <tr>
              <th>Date &amp; Time</th>
              <th>Customer</th>
              <th>Type</th>
              <th>Balance Change</th>
              <th>Cycle</th>
              <th>Note</th>
            </tr>
          </thead>
          <tbody>
            <tr *ngFor="let tx of filtered">
              <td class="text-xs text-slate-500 whitespace-nowrap">{{ fmt(tx.created_at) }}</td>
              <td>
                <p class="font-semibold text-brand-navy">{{ tx.customer_name }}</p>
                <p class="font-mono text-[11px] text-slate-400">{{ tx.customer_code }}</p>
              </td>
              <td>
                <app-badge [variant]="tx.type === 'reward_redeemed' ? 'emerald' : tx.type === 'reward_unlocked' ? 'amber' : 'indigo'">
                  {{ tx.type.replace('_', ' ') }}
                </app-badge>
              </td>
              <td class="font-mono text-xs font-bold">{{ tx.previous_stamps }} → {{ tx.new_stamps }}</td>
              <td class="text-xs text-slate-600">#{{ tx.cycle_number }}</td>
              <td class="text-xs text-slate-500">{{ tx.note || '—' }}</td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  `
})
export class TransactionsComponent implements OnInit {
  loading = true;
  typeFilter = 'all';
  transactions: LoyaltyTransaction[] = [];

  constructor(private readonly auth: AuthService, private readonly loyalty: LoyaltyService) {}

  get filtered(): LoyaltyTransaction[] {
    if (this.typeFilter === 'all') return this.transactions;
    return this.transactions.filter(t => t.type === this.typeFilter);
  }

  async ngOnInit(): Promise<void> {
    try {
      await this.auth.ensureInitialized();
      const biz = this.auth.activeBusiness ?? (await this.auth.refreshActiveBusiness());
      if (!biz) {
        return;
      }
      const res = await this.loyalty.getTransactions(biz.id, 200);
      this.transactions = res.data ?? [];
    } finally {
      this.loading = false;
    }
  }

  fmt(iso: string): string {
    return formatDateTime(iso);
  }
}
