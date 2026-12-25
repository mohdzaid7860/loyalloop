import { CommonModule } from '@angular/common';
import { Component, Input } from '@angular/core';
import { RouterModule } from '@angular/router';
import { LucideAngularModule } from 'lucide-angular';
import { BrandLogoComponent } from '../../shared/components/brand-logo.component';
import { LoyaltyCardPreviewComponent } from '../../shared/components/loyalty-card-preview.component';

@Component({
  selector: 'app-auth-layout',
  standalone: true,
  imports: [CommonModule, RouterModule, LucideAngularModule, BrandLogoComponent, LoyaltyCardPreviewComponent],
  template: `
    <div class="min-h-screen grid lg:grid-cols-12 bg-brand-surface">
      <!-- Left Form Column -->
      <div class="lg:col-span-6 flex flex-col justify-between p-6 sm:p-10 lg:p-14 bg-white">
        <div class="flex items-center justify-between">
          <a routerLink="/">
            <app-brand-logo size="md"></app-brand-logo>
          </a>
          <a routerLink="/" class="text-xs font-semibold text-slate-500 hover:text-brand-indigo inline-flex items-center gap-1">
            <lucide-icon name="arrow-left" class="h-3.5 w-3.5"></lucide-icon>
            <span>Back home</span>
          </a>
        </div>

        <div class="my-10 w-full max-w-md mx-auto">
          <h1 class="text-2xl sm:text-3xl font-extrabold font-display text-brand-navy">{{ heading }}</h1>
          <p class="mt-2 text-sm text-slate-500">{{ subheading }}</p>
          <div class="mt-8">
            <ng-content></ng-content>
          </div>
        </div>

        <p class="text-xs text-slate-400 text-center">
          Protected with Supabase Auth &amp; PostgreSQL Row Level Security
        </p>
      </div>

      <!-- Right Showcase Column -->
      <div class="hidden lg:flex lg:col-span-6 flex-col justify-center items-center p-12 bg-gradient-to-br from-brand-indigo via-[#4C1D95] to-[#0E7490] text-white relative overflow-hidden">
        <div class="absolute -top-24 -right-24 h-80 w-80 rounded-full bg-cyan-400/20 blur-3xl"></div>
        <div class="absolute -bottom-24 -left-24 h-80 w-80 rounded-full bg-violet-400/20 blur-3xl"></div>

        <div class="relative z-10 w-full max-w-md space-y-8">
          <app-loyalty-card-preview
            businessName="Studio Velvet"
            programName="VIP Cut Club"
            customerName="Jordan Lee"
            customerCode="LL-9012C4"
            [currentStamps]="4"
            [requiredStamps]="5"
            theme="midnight_gold"
            rewardDescription="1 more visit to unlock a FREE haircut!"
          ></app-loyalty-card-preview>

          <div class="text-center space-y-2">
            <h2 class="text-2xl font-extrabold font-display">Delight returning clients</h2>
            <p class="text-sm text-indigo-100 leading-relaxed">
              Give every customer a gorgeous digital loyalty card they never lose, and give your barbers a fast 2-second QR scanner.
            </p>
          </div>
        </div>
      </div>
    </div>
  `
})
export class AuthLayoutComponent {
  @Input() heading = '';
  @Input() subheading = '';
}
