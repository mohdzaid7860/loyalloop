import { CommonModule } from '@angular/common';
import { Component } from '@angular/core';
import { Router, RouterModule } from '@angular/router';
import { LucideAngularModule } from 'lucide-angular';
import { AuthService } from '../../core/services/auth.service';
import { getInitials } from '../../core/utils/formatters';
import { BrandLogoComponent } from '../../shared/components/brand-logo.component';

interface NavItem {
  label: string;
  route: string;
  icon: string;
  exact?: boolean;
}

@Component({
  selector: 'app-owner-layout',
  standalone: true,
  imports: [CommonModule, RouterModule, LucideAngularModule, BrandLogoComponent],
  template: `
    <div class="min-h-screen flex bg-brand-surface">
      <!-- Mobile Drawer Backdrop -->
      <div
        *ngIf="mobileMenuOpen"
        class="fixed inset-0 z-40 bg-brand-navy/50 backdrop-blur-sm lg:hidden"
        (click)="mobileMenuOpen = false"
      ></div>

      <!-- Sidebar -->
      <aside
        class="fixed inset-y-0 left-0 z-50 w-64 bg-white border-r border-slate-200/80 flex flex-col transition-transform duration-200 lg:translate-x-0 lg:static lg:z-auto no-print"
        [ngClass]="mobileMenuOpen ? 'translate-x-0' : '-translate-x-full'"
      >
        <div class="h-16 px-5 flex items-center justify-between border-b border-slate-100">
          <a routerLink="/dashboard" (click)="mobileMenuOpen = false">
            <app-brand-logo size="sm"></app-brand-logo>
          </a>
          <button
            type="button"
            (click)="mobileMenuOpen = false"
            class="lg:hidden h-8 w-8 rounded-lg flex items-center justify-center text-slate-400 hover:bg-slate-100"
          >
            <lucide-icon name="x" class="h-4 w-4"></lucide-icon>
          </button>
        </div>

        <!-- Business pill -->
        <div *ngIf="auth.business$ | async as biz" class="px-4 pt-4">
          <div class="rounded-2xl bg-indigo-50/70 border border-indigo-100 p-3 flex items-center gap-2.5">
            <div class="h-9 w-9 rounded-xl bg-brand-indigo text-white flex items-center justify-center font-bold text-xs shrink-0 overflow-hidden">
              <img *ngIf="biz.logo_url" [src]="biz.logo_url" [alt]="biz.name" class="h-full w-full object-cover" />
              <span *ngIf="!biz.logo_url">{{ initials(biz.name) }}</span>
            </div>
            <div class="min-w-0">
              <p class="text-xs font-bold text-brand-navy truncate">{{ biz.name }}</p>
              <p class="text-[11px] text-slate-500 truncate">{{ biz.category }}</p>
            </div>
          </div>
        </div>

        <!-- Navigation Links -->
        <nav class="flex-1 overflow-y-auto px-3 py-4 space-y-1">
          <a
            *ngFor="let item of navItems"
            [routerLink]="item.route"
            [routerLinkActiveOptions]="{ exact: !!item.exact }"
            routerLinkActive="bg-gradient-to-r from-brand-indigo to-brand-violet text-white shadow-glow"
            (click)="mobileMenuOpen = false"
            class="flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium text-slate-600 hover:bg-slate-100 hover:text-brand-navy transition-all"
          >
            <lucide-icon [name]="item.icon" class="h-4 w-4 shrink-0"></lucide-icon>
            <span class="truncate">{{ item.label }}</span>
          </a>

          <div class="pt-4 mt-4 border-t border-slate-100">
            <a
              routerLink="/staff"
              class="flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-semibold text-emerald-700 bg-emerald-50 hover:bg-emerald-100 transition-colors"
            >
              <lucide-icon name="scan-line" class="h-4 w-4 shrink-0"></lucide-icon>
              <span>Open Staff Scanner</span>
            </a>
          </div>
        </nav>

        <!-- Footer User -->
        <div class="p-4 border-t border-slate-100 flex items-center justify-between gap-2">
          <div class="flex items-center gap-2.5 min-w-0">
            <div class="h-8 w-8 rounded-full bg-slate-100 text-brand-navy flex items-center justify-center text-xs font-bold shrink-0">
              {{ initials(auth.profile?.full_name) }}
            </div>
            <div class="min-w-0">
              <p class="text-xs font-semibold text-brand-navy truncate">{{ auth.profile?.full_name || 'Owner' }}</p>
              <p class="text-[11px] text-slate-400 truncate">{{ auth.profile?.email }}</p>
            </div>
          </div>
          <button
            type="button"
            (click)="logout()"
            class="h-8 w-8 rounded-lg flex items-center justify-center text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors shrink-0"
            title="Sign out"
            aria-label="Sign out"
          >
            <lucide-icon name="log-out" class="h-4 w-4"></lucide-icon>
          </button>
        </div>
      </aside>

      <!-- Main Area -->
      <div class="flex-1 flex flex-col min-w-0 overflow-x-clip">
        <!-- Mobile Top Bar -->
        <header class="h-14 lg:hidden bg-white border-b border-slate-200/80 px-4 flex items-center justify-between sticky top-0 z-30 no-print">
          <button
            type="button"
            (click)="mobileMenuOpen = true"
            class="h-9 w-9 rounded-xl flex items-center justify-center text-brand-navy hover:bg-slate-100"
            aria-label="Open menu"
          >
            <lucide-icon name="menu" class="h-5 w-5"></lucide-icon>
          </button>
          <app-brand-logo size="sm"></app-brand-logo>
          <a routerLink="/staff" class="h-9 w-9 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center" aria-label="Scanner">
            <lucide-icon name="scan-line" class="h-4 w-4"></lucide-icon>
          </a>
        </header>

        <!-- Desktop Top Bar showing clear signed-in status -->
        <header class="hidden lg:flex h-16 bg-white/90 backdrop-blur-md border-b border-slate-200/80 px-8 items-center justify-between sticky top-0 z-30 no-print">
          <div class="flex items-center gap-3 min-w-0">
            <a routerLink="/" class="text-xs font-medium text-slate-500 hover:text-brand-indigo transition-colors">
              Home
            </a>
            <span class="text-slate-300">/</span>
            <span class="text-sm font-bold text-brand-navy truncate">
              {{ (auth.business$ | async)?.name || 'Owner Workspace' }}
            </span>
          </div>

          <div class="flex items-center gap-3">
            <div class="inline-flex items-center gap-2 rounded-full bg-emerald-50 border border-emerald-200/80 pl-2 pr-3.5 py-1.5">
              <span class="h-2 w-2 rounded-full bg-emerald-500 animate-pulse"></span>
              <span class="text-xs font-semibold text-emerald-900">
                Signed in: {{ auth.profile?.full_name || auth.user?.email }}
              </span>
              <span class="text-[10px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded bg-emerald-200/70 text-emerald-900">
                {{ auth.profile?.role || 'owner' }}
              </span>
            </div>
            <button type="button" (click)="logout()" class="ll-btn-secondary text-xs px-3 py-2">
              <lucide-icon name="log-out" class="h-3.5 w-3.5"></lucide-icon>
              <span>Log out</span>
            </button>
          </div>
        </header>

        <main class="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">
          <router-outlet></router-outlet>
        </main>
      </div>
    </div>
  `
})
export class OwnerLayoutComponent {
  mobileMenuOpen = false;

  navItems: NavItem[] = [
    { label: 'Overview', route: '/dashboard', icon: 'layout-dashboard', exact: true },
    { label: 'Customers', route: '/dashboard/customers', icon: 'users' },
    { label: 'Loyalty Programs', route: '/dashboard/programs', icon: 'credit-card' },
    { label: 'QR Codes', route: '/dashboard/qr-codes', icon: 'qr-code' },
    { label: 'Staff Management', route: '/dashboard/staff', icon: 'user-plus' },
    { label: 'Transactions', route: '/dashboard/transactions', icon: 'history' },
    { label: 'Rewards', route: '/dashboard/rewards', icon: 'gift' },
    { label: 'Business Settings', route: '/dashboard/settings', icon: 'settings' },
    { label: 'My Profile', route: '/dashboard/profile', icon: 'user' }
  ];

  constructor(readonly auth: AuthService, private readonly router: Router) {}

  initials(name?: string | null): string {
    return getInitials(name);
  }

  async logout(): Promise<void> {
    await this.auth.signOut();
    await this.router.navigateByUrl('/auth/login');
  }
}
