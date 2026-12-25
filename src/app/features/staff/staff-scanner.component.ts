import { CommonModule } from '@angular/common';
import { Component, ElementRef, OnDestroy, OnInit, ViewChild } from '@angular/core';
import { FormsModule } from '@angular/forms';
import jsQR from 'jsqr';
import { LucideAngularModule } from 'lucide-angular';
import { Customer, CustomerCardView } from '../../core/models/domain.models';
import { AuthService } from '../../core/services/auth.service';
import { LoyaltyService } from '../../core/services/loyalty.service';
import { ToastService } from '../../core/services/toast.service';
import { extractTokenFromQrPayload } from '../../core/utils/loyalty-logic';
import { BadgeComponent } from '../../shared/components/badge.component';
import { LoyaltyCardPreviewComponent } from '../../shared/components/loyalty-card-preview.component';

@Component({
  selector: 'app-staff-scanner',
  standalone: true,
  imports: [CommonModule, FormsModule, LucideAngularModule, BadgeComponent, LoyaltyCardPreviewComponent],
  template: `
    <div class="space-y-5">
      <!-- Mode Toggle -->
      <div class="grid grid-cols-2 gap-2 p-1.5 rounded-2xl bg-white/10 border border-white/10">
        <button
          type="button"
          (click)="switchMode('scan')"
          class="flex items-center justify-center gap-2 py-2.5 rounded-xl text-xs sm:text-sm font-bold transition-all"
          [ngClass]="mode === 'scan' ? 'bg-gradient-to-r from-brand-indigo to-brand-cyan text-white shadow-glow' : 'text-slate-300 hover:text-white'"
        >
          <lucide-icon name="camera" class="h-4 w-4"></lucide-icon>
          <span>Scan QR</span>
        </button>
        <button
          type="button"
          (click)="switchMode('search')"
          class="flex items-center justify-center gap-2 py-2.5 rounded-xl text-xs sm:text-sm font-bold transition-all"
          [ngClass]="mode === 'search' ? 'bg-gradient-to-r from-brand-indigo to-brand-cyan text-white shadow-glow' : 'text-slate-300 hover:text-white'"
        >
          <lucide-icon name="search" class="h-4 w-4"></lucide-icon>
          <span>Manual Search</span>
        </button>
      </div>

      <!-- Camera Scanner Panel -->
      <div *ngIf="mode === 'scan' && !selectedCard" class="rounded-3xl bg-slate-900 border border-white/10 overflow-hidden shadow-2xl">
        <div class="relative aspect-[3/4] sm:aspect-[4/3] bg-black flex items-center justify-center overflow-hidden">
          <video #videoEl autoplay playsinline muted class="h-full w-full object-cover" [class.hidden]="!cameraActive"></video>
          <canvas #canvasEl class="hidden"></canvas>

          <!-- Animated Scan Frame -->
          <div *ngIf="cameraActive" class="pointer-events-none absolute inset-0 flex items-center justify-center p-8">
            <div class="relative w-full max-w-[260px] aspect-square rounded-3xl border-2 border-white/30">
              <span class="absolute -top-0.5 -left-0.5 h-8 w-8 border-t-4 border-l-4 border-brand-cyan rounded-tl-2xl"></span>
              <span class="absolute -top-0.5 -right-0.5 h-8 w-8 border-t-4 border-r-4 border-brand-cyan rounded-tr-2xl"></span>
              <span class="absolute -bottom-0.5 -left-0.5 h-8 w-8 border-b-4 border-l-4 border-brand-cyan rounded-bl-2xl"></span>
              <span class="absolute -bottom-0.5 -right-0.5 h-8 w-8 border-b-4 border-r-4 border-brand-cyan rounded-br-2xl"></span>
              <div class="absolute left-4 right-4 h-0.5 bg-gradient-to-r from-transparent via-brand-cyan to-transparent shadow-[0_0_12px_#06B6D4] animate-scanline"></div>
            </div>
          </div>

          <!-- Camera Off / Permission Prompt -->
          <div *ngIf="!cameraActive" class="p-8 text-center space-y-4">
            <div class="h-16 w-16 rounded-2xl bg-white/10 text-brand-cyan flex items-center justify-center mx-auto">
              <lucide-icon name="camera" class="h-8 w-8"></lucide-icon>
            </div>
            <div class="space-y-1">
              <h2 class="text-lg font-bold">{{ cameraError ? 'Camera Access Needed' : 'Ready to Scan' }}</h2>
              <p class="text-xs text-slate-400 max-w-xs mx-auto leading-relaxed">
                {{ cameraError || 'Point your mobile camera at the customer’s LoyalLoop QR code to view their balance and issue a stamp.' }}
              </p>
            </div>
            <button type="button" (click)="startCamera()" class="ll-btn-primary text-sm">
              <lucide-icon name="camera" class="h-4 w-4"></lucide-icon>
              <span>{{ cameraError ? 'Retry Camera' : 'Start Camera' }}</span>
            </button>
          </div>
        </div>

        <!-- Scanner Controls -->
        <div class="p-4 flex items-center justify-between gap-3 bg-slate-900/95 border-t border-white/10">
          <p class="text-xs text-slate-400 truncate">
            {{ cameraActive ? 'Scanning for customer QR code...' : 'Camera stopped' }}
          </p>
          <div class="flex items-center gap-2">
            <button
              *ngIf="cameraActive && torchSupported"
              type="button"
              (click)="toggleTorch()"
              class="h-10 w-10 rounded-xl flex items-center justify-center transition-colors"
              [ngClass]="torchOn ? 'bg-amber-400 text-slate-950' : 'bg-white/10 text-white hover:bg-white/20'"
              aria-label="Toggle flashlight"
            >
              <lucide-icon [name]="torchOn ? 'flashlight-off' : 'flashlight'" class="h-4 w-4"></lucide-icon>
            </button>
            <button
              *ngIf="cameraActive"
              type="button"
              (click)="stopCamera()"
              class="rounded-xl bg-white/10 px-3 py-2 text-xs font-semibold hover:bg-white/20"
            >
              Stop
            </button>
          </div>
        </div>
      </div>

      <!-- Manual Search Panel -->
      <div *ngIf="mode === 'search' && !selectedCard" class="rounded-3xl bg-white text-brand-navy p-5 sm:p-6 space-y-4 shadow-2xl">
        <div>
          <h2 class="text-lg font-bold">Find Customer Manually</h2>
          <p class="text-xs text-slate-500">Search by name, mobile number, or customer ID.</p>
        </div>

        <div class="relative">
          <lucide-icon name="search" class="h-4 w-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2"></lucide-icon>
          <input
            type="text"
            [(ngModel)]="searchQuery"
            placeholder="e.g. Maya or 555-1234"
            class="ll-input pl-10"
          />
        </div>

        <p *ngIf="loadingCustomers" class="text-xs text-slate-400 text-center py-4">Loading customers...</p>

        <p *ngIf="!loadingCustomers && filteredCustomers.length === 0" class="text-xs text-slate-400 text-center py-6">
          No matching customers found in your business.
        </p>

        <div *ngIf="!loadingCustomers && filteredCustomers.length > 0" class="divide-y divide-slate-100 max-h-80 overflow-y-auto">
          <button
            *ngFor="let c of filteredCustomers"
            type="button"
            (click)="selectCustomer(c)"
            class="w-full py-3 px-2 flex items-center justify-between gap-3 text-left hover:bg-slate-50 rounded-xl transition-colors"
          >
            <div class="min-w-0">
              <p class="text-sm font-bold text-brand-navy truncate">{{ c.full_name }}</p>
              <p class="text-xs font-mono text-slate-500">{{ c.mobile_raw }} • {{ c.customer_code }}</p>
            </div>
            <app-badge [variant]="c.card?.status === 'reward_unlocked' ? 'emerald' : 'indigo'">
              {{ c.card?.current_stamps || 0 }} stamps
            </app-badge>
          </button>
        </div>
      </div>

      <!-- Lookup Error Banner -->
      <div *ngIf="lookupError" class="rounded-2xl bg-rose-500/20 border border-rose-400/40 p-4 text-sm text-rose-100 flex items-center justify-between gap-3">
        <span>{{ lookupError }}</span>
        <button type="button" (click)="lookupError = ''" class="text-rose-200 hover:text-white">
          <lucide-icon name="x" class="h-4 w-4"></lucide-icon>
        </button>
      </div>

      <!-- Scanned / Selected Customer Action Card -->
      <div *ngIf="selectedCard" class="space-y-4 animate-stamp-pop">
        <div class="flex items-center justify-between">
          <h2 class="text-base font-bold text-white">Customer Verified</h2>
          <button type="button" (click)="clearSelection()" class="inline-flex items-center gap-1 rounded-xl bg-white/10 px-3 py-1.5 text-xs font-semibold hover:bg-white/20">
            <lucide-icon name="arrow-left" class="h-3.5 w-3.5"></lucide-icon>
            <span>Scan Next</span>
          </button>
        </div>

        <app-loyalty-card-preview
          [businessName]="selectedCard.business.name"
          [programName]="selectedCard.program.name"
          [logoUrl]="selectedCard.business.logo_url"
          [customerName]="selectedCard.customer_name"
          [customerCode]="selectedCard.customer_code"
          [currentStamps]="selectedCard.card.current_stamps"
          [requiredStamps]="selectedCard.program.required_stamps"
          [rewardDescription]="selectedCard.program.reward_description"
          [theme]="selectedCard.program.card_theme || selectedCard.business.card_theme"
          [cycleNumber]="selectedCard.card.cycle_number"
          [showQr]="false"
        ></app-loyalty-card-preview>

        <!-- Action Panel -->
        <div class="rounded-3xl bg-white text-brand-navy p-5 space-y-3 shadow-2xl">
          <div *ngIf="actionFeedback" class="rounded-2xl p-3.5 text-sm font-semibold flex items-center gap-2.5" [ngClass]="actionFeedback.ok ? 'bg-emerald-50 text-emerald-800 border border-emerald-200' : 'bg-rose-50 text-rose-800 border border-rose-200'">
            <lucide-icon [name]="actionFeedback.ok ? 'check-circle-2' : 'alert-circle'" class="h-5 w-5 shrink-0"></lucide-icon>
            <span>{{ actionFeedback.text }}</span>
          </div>

          <button
            *ngIf="selectedCard.active_reward"
            type="button"
            (click)="redeemReward()"
            [disabled]="acting"
            class="ll-btn-success w-full py-4 text-base"
          >
            <lucide-icon *ngIf="acting" name="refresh-cw" class="h-5 w-5 animate-spin"></lucide-icon>
            <lucide-icon *ngIf="!acting" name="gift" class="h-5 w-5"></lucide-icon>
            <span>{{ acting ? 'Redeeming...' : 'Redeem Free Haircut (Reset to 0)' }}</span>
          </button>

          <button
            *ngIf="!selectedCard.active_reward"
            type="button"
            (click)="issueStamp()"
            [disabled]="acting"
            class="ll-btn-primary w-full py-4 text-base"
          >
            <lucide-icon *ngIf="acting" name="refresh-cw" class="h-5 w-5 animate-spin"></lucide-icon>
            <lucide-icon *ngIf="!acting" name="plus" class="h-5 w-5"></lucide-icon>
            <span>{{ acting ? 'Recording Stamp...' : 'Issue +1 Stamp (Paid Haircut)' }}</span>
          </button>

          <p class="text-[11px] text-center text-slate-400">
            Protected by atomic row-locking, idempotency keys &amp; a 60s duplicate-stamp cooldown.
          </p>
        </div>
      </div>
    </div>
  `
})
export class StaffScannerComponent implements OnInit, OnDestroy {
  @ViewChild('videoEl') videoRef?: ElementRef<HTMLVideoElement>;
  @ViewChild('canvasEl') canvasRef?: ElementRef<HTMLCanvasElement>;

  mode: 'scan' | 'search' = 'scan';
  cameraActive = false;
  cameraError = '';
  torchSupported = false;
  torchOn = false;
  lookupError = '';
  acting = false;
  actionFeedback: { ok: boolean; text: string } | null = null;

  loadingCustomers = false;
  searchQuery = '';
  customers: Customer[] = [];
  selectedCard: CustomerCardView | null = null;

  private stream: MediaStream | null = null;
  private scanTimer: number | null = null;
  private isLookingUp = false;

  constructor(
    private readonly auth: AuthService,
    private readonly loyalty: LoyaltyService,
    private readonly toast: ToastService
  ) {}

  get filteredCustomers(): Customer[] {
    const q = this.searchQuery.trim().toLowerCase();
    if (!q) return this.customers.slice(0, 15);
    return this.customers
      .filter(
        c =>
          c.full_name.toLowerCase().includes(q) ||
          c.mobile_raw.toLowerCase().includes(q) ||
          c.customer_code.toLowerCase().includes(q)
      )
      .slice(0, 20);
  }

  async ngOnInit(): Promise<void> {
    await this.loadCustomers();
  }

  ngOnDestroy(): void {
    this.stopCamera();
  }

  async switchMode(next: 'scan' | 'search'): Promise<void> {
    this.mode = next;
    this.lookupError = '';
    if (next === 'search') {
      this.stopCamera();
      await this.loadCustomers();
    }
  }

  private async loadCustomers(): Promise<void> {
    const biz = this.auth.activeBusiness;
    if (!biz) return;
    this.loadingCustomers = true;
    const res = await this.loyalty.getCustomers(biz.id);
    this.customers = res.data ?? [];
    this.loadingCustomers = false;
  }

  async startCamera(): Promise<void> {
    this.cameraError = '';
    this.lookupError = '';
    try {
      if (!navigator.mediaDevices?.getUserMedia) {
        this.cameraError = 'Camera API is unavailable on this browser or insecure connection (use HTTPS or localhost).';
        return;
      }
      this.stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: { ideal: 'environment' } },
        audio: false
      });

      this.cameraActive = true;
      setTimeout(() => {
        const video = this.videoRef?.nativeElement;
        if (!video || !this.stream) return;
        video.srcObject = this.stream;
        video.play().catch(() => {});

        const track = this.stream.getVideoTracks()[0];
        const caps = (track.getCapabilities ? track.getCapabilities() : {}) as { torch?: boolean };
        this.torchSupported = Boolean(caps.torch);

        this.scanLoop();
      }, 50);
    } catch (err) {
      this.cameraActive = false;
      this.cameraError =
        'Camera permission was denied or no camera was detected. You can allow camera access or use Manual Search.';
    }
  }

  stopCamera(): void {
    if (this.scanTimer !== null) {
      cancelAnimationFrame(this.scanTimer);
      this.scanTimer = null;
    }
    this.stream?.getTracks().forEach(t => t.stop());
    this.stream = null;
    this.cameraActive = false;
    this.torchOn = false;
  }

  async toggleTorch(): Promise<void> {
    const track = this.stream?.getVideoTracks()[0];
    if (!track) return;
    try {
      const next = !this.torchOn;
      await track.applyConstraints({
        advanced: [{ torch: next } as MediaTrackConstraintSet]
      });
      this.torchOn = next;
    } catch {
      this.toast.warning('Flashlight unavailable on this device');
    }
  }

  private scanLoop = (): void => {
    if (!this.cameraActive || this.isLookingUp) {
      return;
    }
    const video = this.videoRef?.nativeElement;
    const canvas = this.canvasRef?.nativeElement;
    if (video && canvas && video.readyState === video.HAVE_ENOUGH_DATA) {
      canvas.width = video.videoWidth;
      canvas.height = video.videoHeight;
      const ctx = canvas.getContext('2d', { willReadFrequently: true });
      if (ctx) {
        ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
        const img = ctx.getImageData(0, 0, canvas.width, canvas.height);
        const decoded = jsQR(img.data, img.width, img.height, { inversionAttempts: 'dontInvert' });
        if (decoded?.data) {
          this.handleQrDecoded(decoded.data);
          return;
        }
      }
    }
    this.scanTimer = requestAnimationFrame(this.scanLoop);
  };

  private async handleQrDecoded(rawPayload: string): Promise<void> {
    const token = extractTokenFromQrPayload(rawPayload);
    if (!token) {
      this.lookupError = 'Unrecognized QR code. Please scan a valid LoyalLoop customer loyalty card.';
      setTimeout(() => {
        if (this.cameraActive) this.scanLoop();
      }, 1500);
      return;
    }

    this.stopCamera();
    await this.lookupToken(token);
  }

  async selectCustomer(customer: Customer): Promise<void> {
    if (!customer.card_token) {
      this.lookupError = 'This customer does not have an active card token.';
      return;
    }
    await this.lookupToken(customer.card_token);
  }

  private async lookupToken(token: string): Promise<void> {
    this.isLookingUp = true;
    this.lookupError = '';
    this.actionFeedback = null;
    const res = await this.loyalty.lookupCustomerForStaff(token);
    this.isLookingUp = false;

    if (res.error || !res.data) {
      this.lookupError = res.error || 'Customer not found.';
      return;
    }
    this.selectedCard = res.data;
  }

  async issueStamp(): Promise<void> {
    if (!this.selectedCard || this.acting) return;
    this.acting = true;
    this.actionFeedback = null;
    const res = await this.loyalty.issueStamp(this.selectedCard.customer_id);
    this.acting = false;

    if (res.error || !res.data) {
      this.actionFeedback = { ok: false, text: res.error || 'Could not issue stamp.' };
      return;
    }

    this.actionFeedback = { ok: true, text: res.data.message };
    this.toast.success(res.data.reward_unlocked ? 'Reward Unlocked!' : 'Stamp Issued', res.data.message);
    await this.lookupToken(this.selectedCard.card_token);
    this.actionFeedback = { ok: true, text: res.data.message };
  }

  async redeemReward(): Promise<void> {
    if (!this.selectedCard?.active_reward || this.acting) return;
    this.acting = true;
    this.actionFeedback = null;
    const res = await this.loyalty.redeemReward(this.selectedCard.active_reward.id);
    this.acting = false;

    if (res.error || !res.data) {
      this.actionFeedback = { ok: false, text: res.error || 'Could not redeem reward.' };
      return;
    }

    this.actionFeedback = { ok: true, text: res.data.message };
    this.toast.success('Reward Redeemed!', res.data.message);
    await this.lookupToken(this.selectedCard.card_token);
    this.actionFeedback = { ok: true, text: res.data.message };
  }

  clearSelection(): void {
    this.selectedCard = null;
    this.actionFeedback = null;
    this.lookupError = '';
  }
}
