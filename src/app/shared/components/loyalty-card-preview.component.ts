import { CommonModule } from '@angular/common';
import { Component, Input, OnChanges } from '@angular/core';
import { LucideAngularModule } from 'lucide-angular';
import { CARD_THEMES, CardTheme, CardThemeOption } from '../../core/models/domain.models';
import { getInitials } from '../../core/utils/formatters';
import { progressPercentage, remainingStampsCount } from '../../core/utils/loyalty-logic';
import { QrDisplayComponent } from './qr-display.component';

@Component({
  selector: 'app-loyalty-card-preview',
  standalone: true,
  imports: [CommonModule, LucideAngularModule, QrDisplayComponent],
  styles: [':host { display: block; width: 100%; }'],
  template: `
    <div
      class="relative w-full max-w-md mx-auto rounded-3xl p-6 shadow-card overflow-hidden transition-all duration-300"
      [ngClass]="themeConfig.bgClass"
    >
      <!-- Decorative orbs -->
      <div class="pointer-events-none absolute -top-12 -right-12 h-40 w-40 rounded-full bg-white/15 blur-2xl"></div>
      <div class="pointer-events-none absolute -bottom-16 -left-10 h-44 w-44 rounded-full bg-black/10 blur-2xl"></div>

      <!-- Top Header -->
      <div class="relative flex items-center justify-between gap-3">
        <div class="flex items-center gap-3 min-w-0">
          <div
            class="h-12 w-12 rounded-2xl overflow-hidden flex items-center justify-center shrink-0 shadow-sm"
            [ngClass]="themeConfig.id === 'ocean_frost' ? 'bg-indigo-600 text-white' : 'bg-white/20 backdrop-blur-md text-white ring-1 ring-white/30'"
          >
            <img
              *ngIf="logoUrl"
              [src]="logoUrl"
              [alt]="businessName + ' logo'"
              class="h-full w-full object-cover"
            />
            <span *ngIf="!logoUrl" class="text-base font-extrabold font-display">
              {{ initials }}
            </span>
          </div>
          <div class="min-w-0">
            <h3 class="font-display font-bold text-lg leading-tight truncate" [ngClass]="themeConfig.textColor">
              {{ businessName || 'Your Salon Name' }}
            </h3>
            <p class="text-xs truncate mt-0.5" [ngClass]="themeConfig.mutedTextColor">
              {{ programName || 'Haircut Rewards Club' }}
            </p>
          </div>
        </div>

        <span
          class="inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-bold uppercase tracking-wide shrink-0 backdrop-blur-sm"
          [ngClass]="isUnlocked ? 'bg-emerald-400 text-slate-950 animate-confetti-bounce' : themeConfig.badgeBg"
        >
          <lucide-icon [name]="isUnlocked ? 'gift' : 'award'" class="h-3.5 w-3.5"></lucide-icon>
          <span>{{ isUnlocked ? 'Unlocked!' : 'Cycle ' + cycleNumber }}</span>
        </span>
      </div>

      <!-- Customer Name & ID -->
      <div class="relative mt-5 flex items-end justify-between gap-3">
        <div>
          <p class="text-[10px] font-semibold uppercase tracking-widest opacity-75" [ngClass]="themeConfig.mutedTextColor">
            Member
          </p>
          <p class="text-base font-bold leading-snug" [ngClass]="themeConfig.textColor">
            {{ customerName || 'Valued Member' }}
          </p>
        </div>
        <div class="text-right">
          <p class="text-[10px] font-semibold uppercase tracking-widest opacity-75" [ngClass]="themeConfig.mutedTextColor">
            Member ID
          </p>
          <p class="font-mono text-xs font-semibold tracking-wider" [ngClass]="themeConfig.textColor">
            {{ customerCode || 'LL-8492A1' }}
          </p>
        </div>
      </div>

      <!-- Stamp Slots -->
      <div
        class="relative mt-5 rounded-2xl p-4 backdrop-blur-md"
        [ngClass]="themeConfig.id === 'ocean_frost' ? 'bg-white/90 border border-indigo-100 shadow-inner' : 'bg-white/15 ring-1 ring-white/20'"
      >
        <div class="flex items-center justify-between mb-3">
          <span class="text-xs font-semibold" [ngClass]="themeConfig.textColor">
            {{ clampedStamps }} / {{ requiredStamps }} stamps completed
          </span>
          <span class="text-[11px] font-semibold" [ngClass]="themeConfig.mutedTextColor">
            {{ isUnlocked ? 'Reward ready!' : remaining + ' more to free cut' }}
          </span>
        </div>

        <div class="grid gap-2.5" [ngClass]="gridColsClass">
          <div
            *ngFor="let slot of slots; let i = index; trackBy: trackSlot"
            class="aspect-square rounded-2xl flex items-center justify-center transition-all duration-300 relative"
            [ngClass]="slot.filled
              ? themeConfig.stampActiveBg + ' ' + themeConfig.stampActiveText + ' shadow-md scale-100'
              : (themeConfig.id === 'ocean_frost' ? 'border-2 border-dashed border-slate-300 text-slate-300' : 'border-2 border-dashed border-white/40 text-white/50')"
          >
            <lucide-icon
              *ngIf="slot.filled"
              name="check"
              class="h-5 w-5 stroke-[3] animate-stamp-pop"
            ></lucide-icon>
            <lucide-icon
              *ngIf="!slot.filled && slot.isFinal"
              name="gift"
              class="h-4 w-4"
            ></lucide-icon>
            <lucide-icon
              *ngIf="!slot.filled && !slot.isFinal"
              name="scissors"
              class="h-4 w-4 opacity-70"
            ></lucide-icon>
          </div>
        </div>

        <!-- Progress bar -->
        <div
          class="mt-3.5 h-1.5 w-full rounded-full overflow-hidden"
          [ngClass]="themeConfig.id === 'ocean_frost' ? 'bg-slate-200' : 'bg-white/20'"
        >
          <div
            class="h-full rounded-full transition-all duration-500"
            [style.width.%]="percent"
            [ngClass]="isUnlocked ? 'bg-emerald-400' : (themeConfig.id === 'ocean_frost' ? 'bg-brand-indigo' : 'bg-white')"
          ></div>
        </div>
      </div>

      <!-- Reward Banner when unlocked -->
      <div
        *ngIf="isUnlocked"
        class="relative mt-4 rounded-2xl bg-emerald-500 text-white px-4 py-3.5 shadow-glow-emerald flex items-center gap-3 animate-stamp-pop"
      >
        <div class="h-10 w-10 rounded-xl bg-white/20 flex items-center justify-center shrink-0">
          <lucide-icon name="sparkles" class="h-5 w-5"></lucide-icon>
        </div>
        <div class="min-w-0">
          <p class="text-sm font-extrabold leading-tight">Congratulations!</p>
          <p class="text-xs text-emerald-50 mt-0.5">
            {{ rewardDescription || 'Your next haircut is FREE.' }}
          </p>
        </div>
      </div>

      <!-- Reward progress text when still collecting (never say FREE unlocked yet!) -->
      <div
        *ngIf="!isUnlocked"
        class="relative mt-4 flex items-center justify-center gap-2 text-xs text-center font-medium"
        [ngClass]="themeConfig.mutedTextColor"
      >
        <lucide-icon name="gift" class="h-3.5 w-3.5 shrink-0"></lucide-icon>
        <span>
          Collect {{ remaining }} more {{ remaining === 1 ? 'stamp' : 'stamps' }} to unlock your free reward!
        </span>
      </div>

      <!-- Optional Customer QR Section -->
      <div *ngIf="showQr && qrValue" class="relative mt-5 pt-5 border-t" [ngClass]="themeConfig.id === 'ocean_frost' ? 'border-slate-200' : 'border-white/20'">
        <div class="flex flex-col items-center justify-center">
          <div class="rounded-2xl bg-white p-3.5 shadow-xl flex items-center justify-center">
            <app-qr-display
              [value]="qrValue"
              [size]="164"
              [foregroundColor]="'#172033'"
              [logoUrl]="logoUrl"
              [showActions]="false"
              [framed]="false"
            ></app-qr-display>
          </div>
          <p class="mt-3 text-[11px] font-medium text-center" [ngClass]="themeConfig.mutedTextColor">
            Show this QR at checkout to collect your stamp
          </p>
        </div>
      </div>
    </div>
  `
})
export class LoyaltyCardPreviewComponent implements OnChanges {
  @Input() businessName = 'Crown & Blade Studio';
  @Input() programName = 'Haircut Rewards Club';
  @Input() logoUrl: string | null = null;
  @Input() customerName = 'Alex Morgan';
  @Input() customerCode = 'LL-8492A1';
  @Input() currentStamps = 3;
  @Input() requiredStamps = 5;
  @Input() rewardDescription = 'Your next haircut is FREE.';
  @Input() theme: CardTheme = 'indigo_wave';
  @Input() cycleNumber = 1;
  @Input() showQr = false;
  @Input() qrValue = '';

  slots: Array<{ index: number; filled: boolean; isFinal: boolean }> = [];
  themeConfig: CardThemeOption = CARD_THEMES[0];

  constructor() {
    this.rebuildSlots();
  }

  ngOnChanges(): void {
    this.themeConfig = CARD_THEMES.find(t => t.id === this.theme) ?? CARD_THEMES[0];
    this.rebuildSlots();
  }

  private rebuildSlots(): void {
    const total = Math.max(1, Math.min(this.requiredStamps || 5, 10));
    const filledCount = this.clampedStamps;
    this.slots = Array.from({ length: total }, (_, i) => ({
      index: i,
      filled: i < filledCount,
      isFinal: i === total - 1
    }));
  }

  trackSlot(_idx: number, slot: { index: number }): number {
    return slot.index;
  }

  get initials(): string {
    return getInitials(this.businessName);
  }

  get clampedStamps(): number {
    return Math.max(0, Math.min(this.currentStamps, this.requiredStamps));
  }

  get remaining(): number {
    return remainingStampsCount(this.clampedStamps, this.requiredStamps);
  }

  get isUnlocked(): boolean {
    return this.clampedStamps >= this.requiredStamps;
  }

  get percent(): number {
    return progressPercentage(this.clampedStamps, this.requiredStamps);
  }

  get gridColsClass(): string {
    if (this.requiredStamps <= 4) return 'grid-cols-4';
    if (this.requiredStamps === 5) return 'grid-cols-5';
    if (this.requiredStamps === 6) return 'grid-cols-6';
    return 'grid-cols-5';
  }
}
