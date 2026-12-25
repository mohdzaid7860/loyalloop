import { CommonModule } from '@angular/common';
import { Component, OnInit } from '@angular/core';
import { Router, RouterModule } from '@angular/router';
import { LucideAngularModule } from 'lucide-angular';
import { CARD_THEMES, CardTheme } from '../../core/models/domain.models';
import { AuthService } from '../../core/services/auth.service';
import { ToastService } from '../../core/services/toast.service';
import { getInitials } from '../../core/utils/formatters';
import { BrandLogoComponent } from '../../shared/components/brand-logo.component';
import { LoyaltyCardPreviewComponent } from '../../shared/components/loyalty-card-preview.component';
import { QrDisplayComponent } from '../../shared/components/qr-display.component';

interface FaqItem {
  q: string;
  a: string;
  open?: boolean;
}

@Component({
  selector: 'app-landing',
  standalone: true,
  imports: [
    CommonModule,
    RouterModule,
    LucideAngularModule,
    BrandLogoComponent,
    LoyaltyCardPreviewComponent,
    QrDisplayComponent
  ],
  template: `
    <div class="min-h-screen bg-brand-surface text-brand-navy">
      <!-- Navigation -->
      <header class="sticky top-0 z-40 border-b border-slate-200/70 bg-white/80 backdrop-blur-xl">
        <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
          <a routerLink="/" class="shrink-0">
            <app-brand-logo size="md"></app-brand-logo>
          </a>

          <nav class="hidden md:flex items-center gap-7 text-sm font-medium text-slate-600">
            <a href="#how-it-works" class="hover:text-brand-indigo transition-colors">How it works</a>
            <a href="#features" class="hover:text-brand-indigo transition-colors">Features</a>
            <a href="#qr-demo" class="hover:text-brand-indigo transition-colors">QR Demo</a>
            <a href="#pricing" class="hover:text-brand-indigo transition-colors">Pricing</a>
            <a href="#faq" class="hover:text-brand-indigo transition-colors">FAQ</a>
          </nav>

          <div class="flex items-center gap-2.5">
            <!-- When NOT logged in -->
            <ng-container *ngIf="!(auth.session$ | async)">
              <span class="hidden sm:inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-2.5 py-1 text-[11px] font-medium text-slate-500">
                <span class="h-1.5 w-1.5 rounded-full bg-slate-400"></span>
                Not signed in
              </span>
              <a routerLink="/auth/login" class="ll-btn-ghost text-sm">Log in</a>
              <a routerLink="/auth/register" class="ll-btn-primary text-sm">
                <span>Start Free</span>
                <lucide-icon name="arrow-right" class="h-4 w-4"></lucide-icon>
              </a>
            </ng-container>

            <!-- When LOGGED IN -->
            <ng-container *ngIf="auth.session$ | async as session">
              <div class="hidden sm:flex items-center gap-2 rounded-full bg-emerald-50 border border-emerald-200/80 pl-1.5 pr-3 py-1">
                <span class="h-6 w-6 rounded-full bg-emerald-600 text-white text-[10px] font-bold flex items-center justify-center shrink-0">
                  {{ initials(auth.profile?.full_name || session.user.email) }}
                </span>
                <span class="h-2 w-2 rounded-full bg-emerald-500 animate-pulse shrink-0"></span>
                <span class="text-xs font-semibold text-emerald-900 max-w-[140px] truncate">
                  {{ auth.profile?.full_name || session.user.email }}
                </span>
              </div>
              <a [routerLink]="auth.getDefaultRouteForRole()" class="ll-btn-primary text-sm">
                <lucide-icon name="layout-dashboard" class="h-4 w-4"></lucide-icon>
                <span>{{ primaryCtaLabel }}</span>
              </a>
              <button type="button" (click)="logout()" class="ll-btn-secondary text-sm px-3" title="Sign out">
                <lucide-icon name="log-out" class="h-4 w-4"></lucide-icon>
                <span class="hidden md:inline">Log out</span>
              </button>
            </ng-container>
          </div>
        </div>
      </header>

      <!-- Hero Section -->
      <section class="relative overflow-hidden ll-mesh-bg pt-14 pb-20 lg:pt-20 lg:pb-28">
        <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div class="grid lg:grid-cols-12 gap-12 items-center">
            <!-- Left Copy -->
            <div class="lg:col-span-6 space-y-7">
              <div class="inline-flex items-center gap-2 rounded-full bg-white px-3.5 py-1.5 shadow-sm border border-indigo-100 text-xs font-semibold text-brand-indigo">
                <lucide-icon name="sparkles" class="h-3.5 w-3.5 text-brand-violet"></lucide-icon>
                <span>Built for modern salons &amp; barbershops</span>
              </div>

              <h1 class="text-4xl sm:text-5xl lg:text-[3.5rem] font-extrabold font-display leading-[1.08] tracking-tight text-brand-navy">
                Turn Every Visit Into a
                <span class="ll-gradient-text">Lasting Relationship.</span>
              </h1>

              <p class="text-base sm:text-lg text-slate-600 leading-relaxed max-w-xl">
                Replace lost paper punch cards with sleek digital loyalty cards. Customers scan your counter QR to join in seconds—no app download needed. Staff scan, stamp, and reward every 6th haircut free.
              </p>

              <div class="flex flex-wrap items-center gap-3.5">
                <a routerLink="/auth/register" class="ll-btn-primary px-6 py-3.5 text-base">
                  <span>Launch Your Loyalty Program</span>
                  <lucide-icon name="arrow-right" class="h-4 w-4"></lucide-icon>
                </a>
                <a href="#qr-demo" class="ll-btn-secondary px-6 py-3.5 text-base">
                  <lucide-icon name="qr-code" class="h-4 w-4 text-brand-indigo"></lucide-icon>
                  <span>See QR Experience</span>
                </a>
              </div>

              <div class="flex flex-wrap items-center gap-x-6 gap-y-2 pt-2 text-xs font-medium text-slate-500">
                <span class="inline-flex items-center gap-1.5">
                  <lucide-icon name="check-circle-2" class="h-4 w-4 text-emerald-500"></lucide-icon>
                  No app download for customers
                </span>
                <span class="inline-flex items-center gap-1.5">
                  <lucide-icon name="check-circle-2" class="h-4 w-4 text-emerald-500"></lucide-icon>
                  Tamper-proof server-side stamps
                </span>
                <span class="inline-flex items-center gap-1.5">
                  <lucide-icon name="check-circle-2" class="h-4 w-4 text-emerald-500"></lucide-icon>
                  Free to launch
                </span>
              </div>
            </div>

            <!-- Right Interactive Loyalty Card Demo -->
            <div class="lg:col-span-6">
              <div class="relative">
                <div class="animate-float">
                  <app-loyalty-card-preview
                    businessName="Crown & Blade Studio"
                    programName="Haircut Rewards Club"
                    customerName="Maya Patel"
                    customerCode="LL-4829K3"
                    [currentStamps]="demoStamps"
                    [requiredStamps]="5"
                    [theme]="demoTheme"
                    [showQr]="false"
                    rewardDescription="Your next haircut is FREE."
                  ></app-loyalty-card-preview>
                </div>

                <!-- Interactive Controls below card -->
                <div class="mt-6 max-w-md mx-auto ll-card p-4 flex flex-col gap-3">
                  <div class="flex items-center justify-between gap-2">
                    <span class="text-xs font-semibold text-slate-500 uppercase tracking-wider">Try the card live</span>
                    <div class="flex items-center gap-1.5">
                      <button
                        *ngFor="let t of themes"
                        type="button"
                        (click)="demoTheme = t.id"
                        [title]="t.name"
                        class="h-6 w-6 rounded-full border-2 transition-transform hover:scale-110"
                        [ngClass]="demoTheme === t.id ? 'border-brand-navy scale-110' : 'border-white shadow-sm'"
                        [style.background]="swatchColor(t.id)"
                      ></button>
                    </div>
                  </div>
                  <div class="flex items-center gap-2">
                    <button
                      type="button"
                      (click)="addDemoStamp()"
                      class="flex-1 text-xs py-2.5"
                      [ngClass]="demoStamps >= 5 ? 'll-btn-success' : 'll-btn-primary'"
                    >
                      <lucide-icon [name]="demoStamps >= 5 ? 'gift' : 'plus'" class="h-4 w-4"></lucide-icon>
                      <span>{{ demoStamps >= 5 ? 'Redeem Free Haircut & Reset' : 'Simulate Paid Haircut (+1 Stamp)' }}</span>
                    </button>
                    <button
                      type="button"
                      (click)="demoStamps = 0"
                      class="ll-btn-secondary text-xs py-2.5 px-3"
                      title="Reset preview"
                    >
                      <lucide-icon name="refresh-cw" class="h-3.5 w-3.5"></lucide-icon>
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <!-- Value Strip -->
      <section class="border-y border-slate-200/70 bg-white">
        <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 grid grid-cols-2 lg:grid-cols-4 gap-6 text-center">
          <div>
            <p class="text-3xl font-extrabold font-display text-brand-indigo">5 Visits</p>
            <p class="mt-1 text-xs font-medium text-slate-500">Default stamp rule — 6th cut free</p>
          </div>
          <div>
            <p class="text-3xl font-extrabold font-display text-brand-violet">10 sec</p>
            <p class="mt-1 text-xs font-medium text-slate-500">Customer QR signup, no password</p>
          </div>
          <div>
            <p class="text-3xl font-extrabold font-display text-brand-cyan">100%</p>
            <p class="mt-1 text-xs font-medium text-slate-500">Atomic server-verified stamps</p>
          </div>
          <div>
            <p class="text-3xl font-extrabold font-display text-emerald-600">$0</p>
            <p class="mt-1 text-xs font-medium text-slate-500">Open-source stack &amp; free tier ready</p>
          </div>
        </div>
      </section>

      <!-- How It Works -->
      <section id="how-it-works" class="py-20 lg:py-24">
        <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div class="text-center max-w-2xl mx-auto">
            <span class="text-xs font-bold uppercase tracking-widest text-brand-indigo">How It Works</span>
            <h2 class="mt-2 text-3xl sm:text-4xl font-extrabold font-display text-brand-navy">
              From paper cards to digital loyalty in 5 minutes
            </h2>
            <p class="mt-3 text-slate-600">
              A seamless experience for owners, barbers, and every customer walking through your door.
            </p>
          </div>

          <div class="mt-14 grid md:grid-cols-3 gap-6">
            <div *ngFor="let step of steps; let i = index" class="ll-card-hover p-7 relative">
              <div class="flex items-center justify-between mb-5">
                <div class="h-12 w-12 rounded-2xl flex items-center justify-center text-white shadow-glow" [ngClass]="step.bg">
                  <lucide-icon [name]="step.icon" class="h-6 w-6"></lucide-icon>
                </div>
                <span class="text-4xl font-extrabold font-display text-slate-100 select-none">0{{ i + 1 }}</span>
              </div>
              <h3 class="text-lg font-bold text-brand-navy">{{ step.title }}</h3>
              <p class="mt-2 text-sm text-slate-600 leading-relaxed">{{ step.desc }}</p>
            </div>
          </div>
        </div>
      </section>

      <!-- QR Code Demonstration -->
      <section id="qr-demo" class="py-20 bg-white border-y border-slate-200/70">
        <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div class="grid lg:grid-cols-2 gap-12 items-center">
            <div class="space-y-5">
              <span class="text-xs font-bold uppercase tracking-widest text-brand-cyan">Dual QR Workflow</span>
              <h2 class="text-3xl sm:text-4xl font-extrabold font-display text-brand-navy">
                Two purpose-built QR codes. Zero friction.
              </h2>
              <p class="text-slate-600 leading-relaxed">
                Every QR code uses cryptographically random opaque tokens with Error Correction Level H and generous quiet zones—never leaking personal data inside the QR payload.
              </p>

              <div class="space-y-4 pt-2">
                <div class="flex gap-4 p-4 rounded-2xl bg-indigo-50/70 border border-indigo-100">
                  <div class="h-10 w-10 rounded-xl bg-brand-indigo text-white flex items-center justify-center shrink-0">
                    <lucide-icon name="qr-code" class="h-5 w-5"></lucide-icon>
                  </div>
                  <div>
                    <h4 class="font-bold text-sm text-brand-navy">1. Counter Registration QR</h4>
                    <p class="text-xs text-slate-600 mt-1">Display your branded poster at reception. New clients scan, enter name &amp; mobile, and instantly receive their unique web card.</p>
                  </div>
                </div>

                <div class="flex gap-4 p-4 rounded-2xl bg-emerald-50/70 border border-emerald-100">
                  <div class="h-10 w-10 rounded-xl bg-emerald-600 text-white flex items-center justify-center shrink-0">
                    <lucide-icon name="scan-line" class="h-5 w-5"></lucide-icon>
                  </div>
                  <div>
                    <h4 class="font-bold text-sm text-brand-navy">2. Customer Member QR</h4>
                    <p class="text-xs text-slate-600 mt-1">Staff scan the customer's card using their mobile camera, verify their balance, and award 1 stamp after checkout.</p>
                  </div>
                </div>
              </div>
            </div>

            <div class="flex justify-center">
              <div class="relative rounded-3xl bg-gradient-to-br from-brand-indigo via-brand-violet to-brand-cyan p-[2px] shadow-card max-w-sm w-full">
                <div class="rounded-[22px] bg-white p-7 text-center">
                  <p class="text-xs font-bold uppercase tracking-widest text-brand-indigo">Sample Counter Poster</p>
                  <h3 class="mt-1 text-xl font-extrabold font-display text-brand-navy">Crown &amp; Blade Studio</h3>
                  <p class="text-xs text-slate-500 mt-1">Scan to join &amp; earn a FREE 6th haircut!</p>
                  <div class="mt-5 flex justify-center">
                    <app-qr-display
                      [value]="sampleQrUrl"
                      [size]="185"
                      foregroundColor="#172033"
                      [showActions]="false"
                    ></app-qr-display>
                  </div>
                  <div class="mt-5 inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-3 py-1 text-[11px] font-medium text-slate-600">
                    <lucide-icon name="shield-check" class="h-3.5 w-3.5 text-emerald-600"></lucide-icon>
                    <span>Level H Error Correction • Print Ready</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <!-- Features Grid -->
      <section id="features" class="py-20 lg:py-24">
        <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div class="text-center max-w-2xl mx-auto">
            <span class="text-xs font-bold uppercase tracking-widest text-brand-violet">Features</span>
            <h2 class="mt-2 text-3xl sm:text-4xl font-extrabold font-display text-brand-navy">
              Everything you need to keep chairs full
            </h2>
            <p class="mt-3 text-slate-600">
              Engineered as a true multi-tenant SaaS with PostgreSQL Row Level Security and atomic stamp accounting.
            </p>
          </div>

          <div class="mt-14 grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
            <div *ngFor="let f of features" class="ll-card-hover p-6">
              <div class="h-11 w-11 rounded-xl flex items-center justify-center mb-4" [ngClass]="f.tone">
                <lucide-icon [name]="f.icon" class="h-5 w-5"></lucide-icon>
              </div>
              <h3 class="font-bold text-base text-brand-navy">{{ f.title }}</h3>
              <p class="mt-2 text-sm text-slate-600 leading-relaxed">{{ f.desc }}</p>
            </div>
          </div>
        </div>
      </section>

      <!-- Pricing Section -->
      <section id="pricing" class="py-20 bg-white border-y border-slate-200/70">
        <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div class="text-center max-w-2xl mx-auto">
            <span class="text-xs font-bold uppercase tracking-widest text-emerald-600">Pricing</span>
            <h2 class="mt-2 text-3xl sm:text-4xl font-extrabold font-display text-brand-navy">
              Simple, transparent MVP plans
            </h2>
            <p class="mt-3 text-slate-600">
              Start completely free on our zero-cost SaaS release. No credit card or payment gateway required.
            </p>
          </div>

          <div class="mt-14 grid md:grid-cols-2 gap-6 max-w-4xl mx-auto">
            <!-- Free Starter -->
            <div class="ll-card p-8 flex flex-col">
              <div class="flex items-center justify-between">
                <h3 class="text-xl font-bold text-brand-navy">Starter Free</h3>
                <span class="rounded-full bg-emerald-50 text-emerald-700 px-3 py-1 text-xs font-bold">Available Now</span>
              </div>
              <p class="mt-2 text-sm text-slate-500">Perfect for single-location salons &amp; barbershops.</p>
              <div class="mt-6 flex items-baseline gap-1">
                <span class="text-5xl font-extrabold font-display text-brand-navy">$0</span>
                <span class="text-sm text-slate-500">/ month</span>
              </div>
              <ul class="mt-6 space-y-3 text-sm text-slate-600 flex-1">
                <li *ngFor="let item of freePlan" class="flex items-start gap-2.5">
                  <lucide-icon name="check" class="h-4 w-4 text-emerald-500 mt-0.5 shrink-0"></lucide-icon>
                  <span>{{ item }}</span>
                </li>
              </ul>
              <a routerLink="/auth/register" class="mt-8 ll-btn-primary w-full py-3">Create Free Account</a>
            </div>

            <!-- Future Pro Demo -->
            <div class="relative rounded-2xl bg-gradient-to-br from-brand-indigo via-brand-violet to-brand-cyan p-[2px] shadow-card">
              <div class="rounded-[14px] bg-brand-navy text-white p-8 h-full flex flex-col">
                <div class="flex items-center justify-between">
                  <h3 class="text-xl font-bold">Studio Growth (Demo)</h3>
                  <span class="rounded-full bg-white/15 text-cyan-300 px-3 py-1 text-xs font-bold">Roadmap</span>
                </div>
                <p class="mt-2 text-sm text-slate-300">Planned extensions for multi-branch chains.</p>
                <div class="mt-6 flex items-baseline gap-1">
                  <span class="text-5xl font-extrabold font-display">$0</span>
                  <span class="text-sm text-slate-400">during MVP</span>
                </div>
                <ul class="mt-6 space-y-3 text-sm text-slate-200 flex-1">
                  <li *ngFor="let item of growthPlan" class="flex items-start gap-2.5">
                    <lucide-icon name="sparkles" class="h-4 w-4 text-cyan-300 mt-0.5 shrink-0"></lucide-icon>
                    <span>{{ item }}</span>
                  </li>
                </ul>
                <a routerLink="/auth/register" class="mt-8 inline-flex items-center justify-center rounded-xl bg-white px-4 py-3 text-sm font-bold text-brand-navy hover:bg-slate-100 transition-colors">
                  Start With Free MVP
                </a>
              </div>
            </div>
          </div>
        </div>
      </section>

      <!-- FAQ -->
      <section id="faq" class="py-20 lg:py-24">
        <div class="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8">
          <div class="text-center">
            <span class="text-xs font-bold uppercase tracking-widest text-brand-indigo">FAQ</span>
            <h2 class="mt-2 text-3xl font-extrabold font-display text-brand-navy">Common questions</h2>
          </div>

          <div class="mt-10 space-y-3">
            <div *ngFor="let item of faqs" class="ll-card overflow-hidden">
              <button
                type="button"
                (click)="item.open = !item.open"
                class="w-full px-6 py-4 text-left flex items-center justify-between gap-4 font-semibold text-brand-navy hover:bg-slate-50/70 transition-colors"
              >
                <span class="text-sm sm:text-base">{{ item.q }}</span>
                <lucide-icon
                  name="chevron-down"
                  class="h-4 w-4 text-slate-400 shrink-0 transition-transform duration-200"
                  [class.rotate-180]="item.open"
                ></lucide-icon>
              </button>
              <div *ngIf="item.open" class="px-6 pb-5 text-sm text-slate-600 leading-relaxed border-t border-slate-100 pt-3">
                {{ item.a }}
              </div>
            </div>
          </div>
        </div>
      </section>

      <!-- Final CTA Banner -->
      <section class="pb-20 px-4 sm:px-6 lg:px-8">
        <div class="max-w-6xl mx-auto rounded-3xl bg-gradient-to-r from-brand-indigo via-brand-violet to-brand-cyan p-10 sm:p-14 text-center text-white shadow-card relative overflow-hidden">
          <h2 class="text-3xl sm:text-4xl font-extrabold font-display">
            Ready to bring your clients back automatically?
          </h2>
          <p class="mt-3 text-indigo-100 max-w-xl mx-auto text-sm sm:text-base">
            Set up your salon's branded digital loyalty card and counter QR poster in under five minutes.
          </p>
          <div class="mt-8 flex flex-wrap justify-center gap-3">
            <a routerLink="/auth/register" class="inline-flex items-center gap-2 rounded-xl bg-white px-6 py-3.5 text-sm font-bold text-brand-indigo shadow-lg hover:bg-slate-50 transition-all">
              <span>Get Started Free</span>
              <lucide-icon name="arrow-right" class="h-4 w-4"></lucide-icon>
            </a>
            <a routerLink="/auth/login" class="inline-flex items-center gap-2 rounded-xl bg-white/15 px-6 py-3.5 text-sm font-bold text-white ring-1 ring-white/30 hover:bg-white/25 transition-all">
              <span>Sign In</span>
            </a>
          </div>
        </div>
      </section>

      <!-- Footer -->
      <footer class="border-t border-slate-200/70 bg-white">
        <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-500">
          <app-brand-logo size="sm"></app-brand-logo>
          <p>Turn Every Visit Into a Lasting Relationship.</p>
          <div class="flex items-center gap-5 font-medium">
            <a routerLink="/auth/login" class="hover:text-brand-indigo">Login</a>
            <a routerLink="/auth/register" class="hover:text-brand-indigo">Register</a>
            <a routerLink="/staff" class="hover:text-brand-indigo">Staff Portal</a>
            <a routerLink="/admin" class="hover:text-brand-indigo">Admin</a>
          </div>
        </div>
      </footer>
    </div>
  `
})
export class LandingComponent implements OnInit {
  demoStamps = 3;
  demoTheme: CardTheme = 'indigo_wave';
  themes = CARD_THEMES;
  sampleQrUrl = `${typeof window !== 'undefined' ? window.location.origin : 'https://loyalloop.app'}/join/DEMO_PREVIEW_TOKEN_0001`;

  constructor(
    readonly auth: AuthService,
    private readonly router: Router,
    private readonly toast: ToastService
  ) {}

  async ngOnInit(): Promise<void> {
    await this.auth.ensureInitialized();
  }

  get primaryCtaLabel(): string {
    if (this.auth.role === 'super_admin') return 'Admin Panel';
    if (this.auth.role === 'staff') return 'Scanner';
    if (!this.auth.activeBusiness?.onboarding_completed) return 'Continue Setup';
    return 'Dashboard';
  }

  initials(name?: string | null): string {
    return getInitials(name);
  }

  async logout(): Promise<void> {
    await this.auth.signOut();
    this.toast.info('Signed out', 'You have been logged out safely.');
    await this.router.navigateByUrl('/');
  }

  steps = [
    {
      icon: 'palette',
      bg: 'bg-gradient-to-br from-brand-indigo to-brand-violet',
      title: 'Design Your Program',
      desc: 'Add your salon logo, pick a card theme, and customize your stamp rule (default: 5 paid haircuts = 6th haircut FREE).'
    },
    {
      icon: 'qr-code',
      bg: 'bg-gradient-to-br from-brand-violet to-fuchsia-500',
      title: 'Print Your Counter QR',
      desc: 'Download high-resolution PNG, SVG, or a printable reception poster. Customers scan to join in 10 seconds with zero app installs.'
    },
    {
      icon: 'scan-line',
      bg: 'bg-gradient-to-br from-brand-cyan to-emerald-500',
      title: 'Scan, Stamp & Reward',
      desc: 'Barbers scan each customer card on mobile, issue 1 verified stamp per visit, and redeem rewards with automatic cycle resets.'
    }
  ];

  features = [
    {
      icon: 'credit-card',
      tone: 'bg-indigo-50 text-brand-indigo',
      title: 'Digital Membership Cards',
      desc: 'Five designer card themes with live progress bars, stamp animations, and reward-unlocked celebrations.'
    },
    {
      icon: 'camera',
      tone: 'bg-cyan-50 text-cyan-600',
      title: 'Mobile Camera Scanner',
      desc: 'Instant browser QR scanning with animated frame, torch toggle, permission help, and manual search fallback.'
    },
    {
      icon: 'shield-check',
      tone: 'bg-emerald-50 text-emerald-600',
      title: 'Fraud-Proof Accounting',
      desc: 'Row-locked PostgreSQL RPCs, idempotency keys, and full audit logs eliminate duplicate stamps and self-stamping.'
    },
    {
      icon: 'users',
      tone: 'bg-violet-50 text-brand-violet',
      title: 'Customer CRM & Deduplication',
      desc: 'Normalized mobile numbers prevent duplicate accounts inside a business while keeping visit history clean.'
    },
    {
      icon: 'bar-chart-3',
      tone: 'bg-amber-50 text-amber-600',
      title: 'Real-Time Analytics',
      desc: 'Track customers, visits, stamps issued, returning visitors, and reward redemptions directly from live queries.'
    },
    {
      icon: 'lock',
      tone: 'bg-rose-50 text-rose-600',
      title: 'Multi-Tenant Security',
      desc: 'Strict Row Level Security isolates every salon, staff role, customer card, and super admin console.'
    }
  ];

  freePlan = [
    'Unlimited customer registrations via QR',
    'Custom branding, logo upload & 5 card themes',
    'Downloadable PNG, SVG & printable QR poster',
    'Mobile camera staff scanner + manual search',
    'Atomic 5-stamp loyalty & reward redemption',
    'Complete transaction & audit history'
  ];

  growthPlan = [
    'Apple Wallet & Google Wallet passes (future)',
    'WhatsApp / SMS retention reminders (future)',
    'Multi-branch loyalty sharing (future)',
    'Automated birthday & win-back campaigns (future)',
    'POS & booking integrations (future)'
  ];

  faqs: FaqItem[] = [
    {
      q: 'Do my customers need to download an app?',
      a: 'No! Customers scan your counter QR code, enter their name and mobile number, and immediately get a secure, unique web link to their digital loyalty card that works on any iPhone or Android browser.',
      open: true
    },
    {
      q: 'Can customers give themselves stamps?',
      a: 'Never. The public customer QR only identifies the card. Stamps can only be issued by an authenticated, active staff member or business owner assigned to that business via a server-side atomic database transaction.'
    },
    {
      q: 'What happens when a customer reaches 5 stamps?',
      a: 'The card automatically switches to Reward Unlocked with a celebratory message ("Congratulations! Your next haircut is FREE."). On the next visit, staff redeem the reward—no new stamp is awarded—and the card resets to 0 for Cycle 2 while keeping all historical transactions.'
    },
    {
      q: 'What prevents duplicate customer signups or double-stamping?',
      a: 'Mobile numbers are normalized and constrained as unique per business at the database level. Stamp issuance uses PostgreSQL row-level locks (FOR UPDATE), unique idempotency keys, and a 60-second cooldown guard.'
    },
    {
      q: 'Is LoyalLoop really free to run for my MVP?',
      a: 'Yes. It uses open-source libraries (Angular, Tailwind CSS, Lucide, Chart.js, qrcode, jsQR) and is fully compatible with the Supabase free tier.'
    }
  ];

  addDemoStamp(): void {
    if (this.demoStamps >= 5) {
      this.demoStamps = 0;
    } else {
      this.demoStamps += 1;
    }
  }

  swatchColor(id: CardTheme): string {
    const colors: Record<CardTheme, string> = {
      indigo_wave: 'linear-gradient(135deg,#5145CD,#06B6D4)',
      midnight_gold: 'linear-gradient(135deg,#0F172A,#F59E0B)',
      emerald_fresh: 'linear-gradient(135deg,#047857,#06B6D4)',
      sunset_glow: 'linear-gradient(135deg,#BE185D,#F97316)',
      ocean_frost: 'linear-gradient(135deg,#FFFFFF,#C7D2FE)'
    };
    return colors[id];
  }
}
