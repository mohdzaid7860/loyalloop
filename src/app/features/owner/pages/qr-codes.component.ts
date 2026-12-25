import { CommonModule } from '@angular/common';
import { Component, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { LucideAngularModule } from 'lucide-angular';
import { Business, LoyaltyProgram, QrToken } from '../../../core/models/domain.models';
import { AuthService } from '../../../core/services/auth.service';
import { ConfirmService } from '../../../core/services/confirm.service';
import { LoyaltyService } from '../../../core/services/loyalty.service';
import { ToastService } from '../../../core/services/toast.service';
import { buildAppUrl } from '../../../core/utils/app-url';
import { getInitials } from '../../../core/utils/formatters';
import { QrDisplayComponent } from '../../../shared/components/qr-display.component';
import { SkeletonComponent } from '../../../shared/components/skeleton.component';

@Component({
  selector: 'app-owner-qr-codes',
  standalone: true,
  imports: [CommonModule, FormsModule, LucideAngularModule, QrDisplayComponent, SkeletonComponent],
  template: `
    <div class="space-y-6">
      <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-4 no-print">
        <div>
          <h1 class="text-2xl font-extrabold font-display text-brand-navy">QR Code Studio</h1>
          <p class="text-sm text-slate-500 mt-0.5">Download high-contrast branded QR codes and print your reception poster.</p>
        </div>
        <div class="flex flex-wrap gap-2">
          <button type="button" (click)="printPoster()" class="ll-btn-primary text-xs sm:text-sm" [disabled]="!joinUrl">
            <lucide-icon name="printer" class="h-4 w-4"></lucide-icon>
            <span>Print Counter Poster</span>
          </button>
          <button type="button" (click)="regenerate()" class="ll-btn-secondary text-xs sm:text-sm" [disabled]="!business">
            <lucide-icon name="refresh-cw" class="h-4 w-4"></lucide-icon>
            <span>Rotate Token</span>
          </button>
        </div>
      </div>

      <app-skeleton *ngIf="loading" variant="card"></app-skeleton>

      <div *ngIf="!loading" class="grid lg:grid-cols-12 gap-8 items-start">
        <!-- QR Controls -->
        <div class="lg:col-span-5 space-y-4 no-print">
          <div class="ll-card p-6 space-y-4">
            <h2 class="text-base font-bold text-brand-navy">Business Registration QR</h2>
            <p class="text-xs text-slate-500 leading-relaxed">
              Customers scan this code with their phone camera to register and instantly receive their unique digital loyalty card. Uses Error Correction Level H for reliable scanning even with your center logo.
            </p>

            <div>
              <label class="ll-label">Registration Link</label>
              <div class="flex gap-2">
                <input type="text" readonly [value]="joinUrl || 'Not generated yet'" class="ll-input font-mono text-xs bg-slate-50" />
                <button type="button" (click)="copyLink()" [disabled]="!joinUrl" class="ll-btn-secondary px-3" title="Copy URL">
                  <lucide-icon name="copy" class="h-4 w-4"></lucide-icon>
                </button>
              </div>
            </div>

            <div class="grid grid-cols-2 gap-3 pt-1">
              <div>
                <label class="ll-label">QR Foreground</label>
                <div class="flex items-center gap-2">
                  <input type="color" [(ngModel)]="qrColor" class="h-9 w-12 rounded-lg border border-slate-200 cursor-pointer p-0.5" />
                  <span class="font-mono text-xs text-slate-600">{{ qrColor }}</span>
                </div>
              </div>
              <div class="flex items-end pb-1">
                <label class="inline-flex items-center gap-2 text-xs font-medium text-slate-600 cursor-pointer">
                  <input type="checkbox" [(ngModel)]="includeLogo" class="rounded border-slate-300 text-brand-indigo" />
                  <span>Include center logo</span>
                </label>
              </div>
            </div>

            <div class="pt-3 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
              <span>Total QR scans</span>
              <span class="font-bold text-brand-navy">{{ qrToken?.scan_count || 0 }}</span>
            </div>
          </div>

          <div class="ll-card p-5 bg-indigo-50/60 border-indigo-100 text-xs text-indigo-900 space-y-1.5">
            <p class="font-bold flex items-center gap-1.5">
              <lucide-icon name="shield-check" class="h-4 w-4 text-brand-indigo"></lucide-icon>
              <span>Security guarantee</span>
            </p>
            <p>Your QR encodes only a random, non-guessable token—never private customer data or stamp authorization.</p>
          </div>
        </div>

        <!-- Printable Branded Counter Poster -->
        <div class="lg:col-span-7 flex justify-center">
          <div class="print-only-poster w-full max-w-md rounded-3xl bg-white border border-slate-200/80 shadow-card overflow-hidden">
            <div class="bg-gradient-to-br from-brand-indigo via-brand-violet to-brand-cyan px-8 py-8 text-center text-white">
              <div class="h-16 w-16 rounded-2xl bg-white/20 backdrop-blur-md ring-2 ring-white/30 mx-auto overflow-hidden flex items-center justify-center mb-3">
                <img *ngIf="business?.logo_url" [src]="business?.logo_url" [alt]="business?.name" class="h-full w-full object-cover" />
                <span *ngIf="!business?.logo_url" class="text-xl font-extrabold font-display">{{ initials }}</span>
              </div>
              <p class="text-[11px] font-bold uppercase tracking-[0.2em] text-indigo-100">Loyalty Rewards</p>
              <h2 class="mt-1 text-2xl font-extrabold font-display">{{ business?.name || 'Your Salon Name' }}</h2>
              <p class="mt-1.5 text-sm text-indigo-50">
                Collect {{ program?.required_stamps || 5 }} stamps &amp; get your {{ program?.reward_title || 'Free Haircut' }}!
              </p>
            </div>

            <div class="p-8 text-center space-y-5">
              <p class="text-xs font-bold uppercase tracking-widest text-slate-400">Scan to join — No app required</p>

              <div *ngIf="joinUrl" class="flex justify-center">
                <app-qr-display
                  [value]="joinUrl"
                  [size]="230"
                  [foregroundColor]="qrColor"
                  [logoUrl]="includeLogo ? (business?.logo_url || null) : null"
                  [filename]="posterFilename"
                ></app-qr-display>
              </div>

              <div *ngIf="!joinUrl" class="py-10 text-xs text-slate-400 border border-dashed border-slate-200 rounded-2xl">
                Connect Supabase to generate your live business registration QR code.
              </div>

              <div class="pt-4 border-t border-slate-100 flex items-center justify-center gap-6 text-[11px] font-semibold text-slate-500">
                <span>1. Scan QR</span>
                <span>•</span>
                <span>2. Save Card</span>
                <span>•</span>
                <span>3. Earn Stamps</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  `
})
export class QrCodesComponent implements OnInit {
  loading = true;
  business: Business | null = null;
  program: LoyaltyProgram | null = null;
  qrToken: QrToken | null = null;
  qrColor = '#172033';
  includeLogo = true;

  constructor(
    private readonly auth: AuthService,
    private readonly loyalty: LoyaltyService,
    private readonly confirm: ConfirmService,
    private readonly toast: ToastService
  ) {}

  get joinUrl(): string {
    return this.qrToken ? buildAppUrl(`/join/${this.qrToken.public_token}`) : '';
  }

  get initials(): string {
    return getInitials(this.business?.name);
  }

  get posterFilename(): string {
    const slug = (this.business?.name || 'loyalloop').toLowerCase().replace(/[^a-z0-9]+/g, '-');
    return `${slug}-registration-qr`;
  }

  async ngOnInit(): Promise<void> {
    try {
      await this.auth.ensureInitialized();
      this.business = this.auth.activeBusiness ?? (await this.auth.refreshActiveBusiness());
      if (!this.business) {
        return;
      }
      const [qrRes, progRes] = await Promise.all([
        this.loyalty.getBusinessRegistrationQr(this.business.id),
        this.loyalty.getActiveProgram(this.business.id)
      ]);
      if (qrRes.error) {
        this.toast.error('Failed to load QR code', qrRes.error);
      }
      if (progRes.error) {
        this.toast.error('Failed to load program', progRes.error);
      }
      this.qrToken = qrRes.data ?? null;
      this.program = progRes.data ?? null;
    } catch (err) {
      this.toast.error('Error loading QR Studio', err instanceof Error ? err.message : 'Please try refreshing.');
    } finally {
      this.loading = false;
    }
  }

  async copyLink(): Promise<void> {
    if (!this.joinUrl) return;
    await navigator.clipboard.writeText(this.joinUrl);
    this.toast.success('Copied!', 'Registration link copied to clipboard.');
  }

  printPoster(): void {
    window.print();
  }

  async regenerate(): Promise<void> {
    if (!this.business) return;
    const ok = await this.confirm.confirm({
      title: 'Rotate Business QR Token?',
      message: 'This will deactivate your old counter QR code immediately and generate a new random token. Existing customer cards remain active.',
      confirmLabel: 'Rotate Token',
      variant: 'danger'
    });
    if (!ok) return;

    const res = await this.loyalty.regenerateBusinessQr(this.business.id);
    if (res.error) {
      this.toast.error('Rotation failed', res.error);
      return;
    }
    this.qrToken = res.data;
    this.toast.success('Token rotated', 'Print your updated counter poster.');
  }
}
