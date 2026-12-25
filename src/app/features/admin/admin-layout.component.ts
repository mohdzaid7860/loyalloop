import { CommonModule } from '@angular/common';
import { Component } from '@angular/core';
import { Router, RouterModule } from '@angular/router';
import { LucideAngularModule } from 'lucide-angular';
import { AuthService } from '../../core/services/auth.service';
import { BrandLogoComponent } from '../../shared/components/brand-logo.component';

@Component({
  selector: 'app-admin-layout',
  standalone: true,
  imports: [CommonModule, RouterModule, LucideAngularModule, BrandLogoComponent],
  template: `
    <div class="min-h-screen bg-brand-surface flex flex-col">
      <header class="h-16 bg-brand-navy text-white px-4 sm:px-8 flex items-center justify-between border-b border-slate-800 sticky top-0 z-30">
        <div class="flex items-center gap-3">
          <app-brand-logo size="sm" [inverted]="true"></app-brand-logo>
          <span class="rounded-full bg-rose-500/20 text-rose-300 border border-rose-500/30 px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wider">
            Super Admin
          </span>
        </div>

        <div class="flex items-center gap-3">
          <span class="hidden sm:inline-flex items-center gap-2 rounded-full bg-emerald-500/15 border border-emerald-400/30 px-3 py-1 text-xs font-semibold text-emerald-200">
            <span class="h-1.5 w-1.5 rounded-full bg-emerald-400 animate-pulse"></span>
            <span class="max-w-[180px] truncate">{{ auth.profile?.email || auth.user?.email }}</span>
          </span>
          <button
            type="button"
            (click)="logout()"
            class="inline-flex items-center gap-1.5 rounded-xl bg-white/10 px-3.5 py-2 text-xs font-semibold hover:bg-white/20 transition-colors"
          >
            <lucide-icon name="log-out" class="h-3.5 w-3.5"></lucide-icon>
            <span>Sign Out</span>
          </button>
        </div>
      </header>

      <main class="flex-1 max-w-7xl w-full mx-auto p-4 sm:p-6 lg:p-8">
        <router-outlet></router-outlet>
      </main>
    </div>
  `
})
export class AdminLayoutComponent {
  constructor(readonly auth: AuthService, private readonly router: Router) {}

  async logout(): Promise<void> {
    await this.auth.signOut();
    await this.router.navigateByUrl('/auth/login');
  }
}
