import { Routes } from '@angular/router';
import { AuthGuard } from './core/guards/auth.guard';
import { GuestGuard } from './core/guards/guest.guard';
import { RoleGuard } from './core/guards/role.guard';

export const APP_ROUTES: Routes = [
  {
    path: '',
    loadComponent: () =>
      import('./features/landing/landing.component').then(m => m.LandingComponent),
    title: 'LoyalLoop — Digital Loyalty for Salons & Barbershops'
  },
  // Authentication
  {
    path: 'auth/login',
    canActivate: [GuestGuard],
    loadComponent: () =>
      import('./features/auth/login.component').then(m => m.LoginComponent),
    title: 'Sign In — LoyalLoop'
  },
  {
    path: 'auth/register',
    canActivate: [GuestGuard],
    loadComponent: () =>
      import('./features/auth/register.component').then(m => m.RegisterComponent),
    title: 'Create Account — LoyalLoop'
  },
  {
    path: 'auth/forgot-password',
    loadComponent: () =>
      import('./features/auth/forgot-password.component').then(m => m.ForgotPasswordComponent),
    title: 'Forgot Password — LoyalLoop'
  },
  {
    path: 'auth/reset-password',
    loadComponent: () =>
      import('./features/auth/reset-password.component').then(m => m.ResetPasswordComponent),
    title: 'Reset Password — LoyalLoop'
  },
  // Onboarding Wizard
  {
    path: 'onboarding',
    canActivate: [AuthGuard, RoleGuard],
    data: { roles: ['business_owner'] },
    loadComponent: () =>
      import('./features/onboarding/onboarding.component').then(m => m.OnboardingComponent),
    title: 'Setup Your Salon — LoyalLoop'
  },
  // Business Owner Dashboard
  {
    path: 'dashboard',
    canActivate: [AuthGuard, RoleGuard],
    data: { roles: ['business_owner', 'super_admin'] },
    loadComponent: () =>
      import('./features/owner/owner-layout.component').then(m => m.OwnerLayoutComponent),
    children: [
      {
        path: '',
        loadComponent: () =>
          import('./features/owner/pages/overview.component').then(m => m.OverviewComponent),
        title: 'Overview — LoyalLoop'
      },
      {
        path: 'customers',
        loadComponent: () =>
          import('./features/owner/pages/customers.component').then(m => m.CustomersComponent),
        title: 'Customers — LoyalLoop'
      },
      {
        path: 'customers/:id',
        loadComponent: () =>
          import('./features/owner/pages/customer-detail.component').then(m => m.CustomerDetailComponent),
        title: 'Customer Profile — LoyalLoop'
      },
      {
        path: 'programs',
        loadComponent: () =>
          import('./features/owner/pages/programs.component').then(m => m.ProgramsComponent),
        title: 'Loyalty Program — LoyalLoop'
      },
      {
        path: 'qr-codes',
        loadComponent: () =>
          import('./features/owner/pages/qr-codes.component').then(m => m.QrCodesComponent),
        title: 'QR Code Studio — LoyalLoop'
      },
      {
        path: 'staff',
        loadComponent: () =>
          import('./features/owner/pages/staff.component').then(m => m.StaffComponent),
        title: 'Staff Management — LoyalLoop'
      },
      {
        path: 'transactions',
        loadComponent: () =>
          import('./features/owner/pages/transactions.component').then(m => m.TransactionsComponent),
        title: 'Transactions — LoyalLoop'
      },
      {
        path: 'rewards',
        loadComponent: () =>
          import('./features/owner/pages/rewards.component').then(m => m.RewardsComponent),
        title: 'Rewards — LoyalLoop'
      },
      {
        path: 'settings',
        loadComponent: () =>
          import('./features/owner/pages/settings.component').then(m => m.SettingsComponent),
        title: 'Business Settings — LoyalLoop'
      },
      {
        path: 'profile',
        loadComponent: () =>
          import('./features/owner/pages/profile.component').then(m => m.ProfileComponent),
        title: 'My Profile — LoyalLoop'
      }
    ]
  },
  // Staff Dashboard & Scanner
  {
    path: 'staff',
    canActivate: [AuthGuard, RoleGuard],
    data: { roles: ['staff', 'business_owner', 'super_admin'] },
    loadComponent: () =>
      import('./features/staff/staff-layout.component').then(m => m.StaffLayoutComponent),
    children: [
      {
        path: '',
        loadComponent: () =>
          import('./features/staff/staff-scanner.component').then(m => m.StaffScannerComponent),
        title: 'Staff Scanner — LoyalLoop'
      }
    ]
  },
  // Super Admin Panel
  {
    path: 'admin',
    canActivate: [AuthGuard, RoleGuard],
    data: { roles: ['super_admin'] },
    loadComponent: () =>
      import('./features/admin/admin-layout.component').then(m => m.AdminLayoutComponent),
    children: [
      {
        path: '',
        loadComponent: () =>
          import('./features/admin/admin-dashboard.component').then(m => m.AdminDashboardComponent),
        title: 'Super Admin — LoyalLoop'
      }
    ]
  },
  // Public Customer-Facing Experiences (No login/password required)
  {
    path: 'join/:token',
    loadComponent: () =>
      import('./features/customer/customer-register.component').then(m => m.CustomerRegisterComponent),
    title: 'Join Loyalty Program — LoyalLoop'
  },
  {
    path: 'card/:token',
    loadComponent: () =>
      import('./features/customer/customer-card.component').then(m => m.CustomerCardComponent),
    title: 'My Digital Loyalty Card — LoyalLoop'
  },
  { path: '**', redirectTo: '' }
];
