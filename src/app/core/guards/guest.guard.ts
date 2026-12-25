import { Injectable } from '@angular/core';
import { CanActivate, Router, UrlTree } from '@angular/router';
import { AuthService } from '../services/auth.service';

@Injectable({ providedIn: 'root' })
export class GuestGuard implements CanActivate {
  constructor(
    private readonly auth: AuthService,
    private readonly router: Router
  ) {}

  async canActivate(): Promise<boolean | UrlTree> {
    await this.auth.ensureInitialized();

    if (this.auth.isAuthenticated) {
      return this.router.createUrlTree([this.auth.getDefaultRouteForRole()]);
    }

    return true;
  }
}
