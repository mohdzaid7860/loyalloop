import { CommonModule } from '@angular/common';
import { Component } from '@angular/core';
import { Router, RouterModule } from '@angular/router';
import { LucideAngularModule } from 'lucide-angular';
import { AuthService } from '../../core/services/auth.service';
import { BrandLogoComponent } from '../../shared/components/brand-logo.component';

@Component({
  selector: 'app-staff-layout',
  standalone: true,
  imports: [CommonModule, RouterModule, LucideAngularModule, BrandLogoComponent],
  template: `
    <div class="min-h-screen bg-brand-navy text-white flex flex-col">
      <!-- Top Bar -->
      <header class="h-16 px-4 sm:px-6 flex items-center justify-between border-b border-white/10 bg-brand-navy/95 backdrop-blur-md sticky top-0 z-30">
        <div class="flex items-center gap-3 min-w-0">
          <app-brand-logo size="sm" [inverted]="true"></app-brand-logo>
          <span class="hidden sm:inline-flex items-center rounded-full bg-white/10 px-2.5 py-0.5 text-[11px] font-semibold text-cyan-300">
            Staff Scanner
          </span>
        </div>

        <div class="flex items-center gap-2">
          <span class="hidden md:inline-flex items-center gap-2 rounded-full bg-emerald-500/15 border border-emerald-400/30 px-3 py-1 text-xs font-semibold text-emerald-200">
            <span class="h-1.5 w-1.5 rounded-full bg-emerald-400 animate-pulse"></span>
            <span class="max-w-[160px] truncate">{{ auth.profile?.full_name || auth.user?.email }}</span>
          </span>
          <a
            *ngIf="auth.role === 'business_owner' || auth.role === 'super_admin'"
            routerLink="/dashboard"
            class="inline-flex items-center gap-1.5 rounded-xl bg-white/10 px-3 py-2 text-xs font-semibold text-white hover:bg-white/20 transition-colors"
          >
            <lucide-icon name="layout-dashboard" class="h-3.5 w-3.5"></lucide-icon>
            <span class="hidden sm:inline">Dashboard</span>
          </a>
          <button
            type="button"
            (click)="logout()"
            class="inline-flex items-center gap-1.5 rounded-xl bg-white/10 px-3 py-2 text-xs font-semibold text-rose-200 hover:bg-rose-500/20 transition-colors"
          >
            <lucide-icon name="log-out" class="h-3.5 w-3.5"></lucide-icon>
            <span class="hidden sm:inline">Logout</span>
          </button>
        </div>
      </header>

      <main class="flex-1 px-4 py-5 sm:py-8 max-w-2xl w-full mx-auto">
        <router-outlet></router-outlet>
      </main>
    </div>
  `
})
export class StaffLayoutComponent {
  constructor(readonly auth: AuthService, private readonly router: Router) {}

  async logout(): Promise<void> {
    await this.auth.signOut();
    await this.router.navigateByUrl('/auth/login');
  }
}
