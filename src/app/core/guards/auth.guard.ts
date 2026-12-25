import { Injectable } from '@angular/core';
import { CanActivate, Router, UrlTree } from '@angular/router';
import { AuthService } from '../services/auth.service';
import { SupabaseService } from '../services/supabase.service';

@Injectable({ providedIn: 'root' })
export class AuthGuard implements CanActivate {
  constructor(
    private readonly auth: AuthService,
    private readonly supabase: SupabaseService,
    private readonly router: Router
  ) {}

  async canActivate(): Promise<boolean | UrlTree> {
    if (!this.supabase.isConfigured) {
      // Allow UI inspection with prominent setup banner; all mutating API calls fail safely.
      return this.router.createUrlTree(['/auth/login'], {
        queryParams: { reason: 'setup_required' }
      });
    }

    await this.auth.ensureInitialized();

    if (this.auth.isAuthenticated) {
      return true;
    }

    return this.router.createUrlTree(['/auth/login']);
  }
}
