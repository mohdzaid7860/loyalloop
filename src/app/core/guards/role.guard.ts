import { Injectable } from '@angular/core';
import { ActivatedRouteSnapshot, CanActivate, Router, UrlTree } from '@angular/router';
import { UserRole } from '../models/domain.models';
import { AuthService } from '../services/auth.service';

@Injectable({ providedIn: 'root' })
export class RoleGuard implements CanActivate {
  constructor(
    private readonly auth: AuthService,
    private readonly router: Router
  ) {}

  async canActivate(route: ActivatedRouteSnapshot): Promise<boolean | UrlTree> {
    await this.auth.ensureInitialized();

    if (!this.auth.isAuthenticated) {
      return this.router.createUrlTree(['/auth/login']);
    }

    const allowedRoles = (route.data['roles'] as UserRole[] | undefined) ?? [];
    const currentRole = this.auth.role;

    if (!currentRole || (allowedRoles.length > 0 && !allowedRoles.includes(currentRole))) {
      return this.router.createUrlTree([this.auth.getDefaultRouteForRole()]);
    }

    return true;
  }
}
