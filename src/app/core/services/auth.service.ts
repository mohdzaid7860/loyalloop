import { Injectable } from '@angular/core';
import { Session, User } from '@supabase/supabase-js';
import { BehaviorSubject } from 'rxjs';
import { environment } from '../../../environments/environment';
import { ApiResult, Business, Profile, UserRole } from '../models/domain.models';
import { buildAppUrl } from '../utils/app-url';
import { SupabaseService } from './supabase.service';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly sessionSubject = new BehaviorSubject<Session | null>(null);
  private readonly profileSubject = new BehaviorSubject<Profile | null>(null);
  private readonly businessSubject = new BehaviorSubject<Business | null>(null);
  private readonly initializedSubject = new BehaviorSubject<boolean>(false);

  readonly session$ = this.sessionSubject.asObservable();
  readonly profile$ = this.profileSubject.asObservable();
  readonly business$ = this.businessSubject.asObservable();
  readonly initialized$ = this.initializedSubject.asObservable();

  private initPromise: Promise<void> | null = null;

  constructor(private readonly supabase: SupabaseService) {
    this.ensureInitialized();
  }

  get session(): Session | null {
    return this.sessionSubject.value;
  }

  get user(): User | null {
    return this.sessionSubject.value?.user ?? null;
  }

  get profile(): Profile | null {
    return this.profileSubject.value;
  }

  get activeBusiness(): Business | null {
    return this.businessSubject.value;
  }

  get isAuthenticated(): boolean {
    return Boolean(this.sessionSubject.value?.user);
  }

  get role(): UserRole | null {
    return this.profileSubject.value?.role ?? null;
  }

  ensureInitialized(): Promise<void> {
    if (!this.initPromise) {
      this.initPromise = this.initialize();
    }
    return this.initPromise;
  }

  private async initialize(): Promise<void> {
    if (!this.supabase.isConfigured) {
      this.initializedSubject.next(true);
      return;
    }

    try {
      const { data } = await this.supabase.client.auth.getSession();
      this.sessionSubject.next(data.session ?? null);
      if (data.session?.user) {
        await this.loadUserContext(data.session.user.id);
      }

      this.supabase.client.auth.onAuthStateChange((event, session) => {
        if (event === 'INITIAL_SESSION') {
          return;
        }
        this.sessionSubject.next(session ?? null);
        if (session?.user) {
          const uid = session.user.id;
          // CRITICAL: Never await Supabase DB queries directly inside onAuthStateChange
          // or supabase-js v2 can deadlock its internal auth lock and stall all queries!
          setTimeout(() => {
            void this.loadUserContext(uid);
          }, 0);
        } else {
          this.profileSubject.next(null);
          this.businessSubject.next(null);
        }
      });
    } catch {
      this.sessionSubject.next(null);
      this.profileSubject.next(null);
      this.businessSubject.next(null);
    } finally {
      this.initializedSubject.next(true);
    }
  }

  private loadContextInFlight: Promise<void> | null = null;

  async loadUserContext(userId: string): Promise<void> {
    if (!this.supabase.isConfigured) {
      return;
    }
    if (this.loadContextInFlight) {
      return this.loadContextInFlight;
    }

    this.loadContextInFlight = (async () => {
      try {
        const { data: profileData } = await this.supabase.client
          .from('profiles')
          .select('*')
          .eq('id', userId)
          .maybeSingle();

        if (profileData) {
          this.profileSubject.next(profileData as Profile);
        }

        await this.refreshActiveBusiness(userId, (profileData as Profile | null)?.role ?? 'business_owner');
      } finally {
        this.loadContextInFlight = null;
      }
    })();

    return this.loadContextInFlight;
  }

  async refreshActiveBusiness(userId?: string, role?: UserRole): Promise<Business | null> {
    const uid = userId ?? this.user?.id;
    const effectiveRole = role ?? this.role;
    if (!uid || !this.supabase.isConfigured) {
      return null;
    }

    if (effectiveRole === 'super_admin') {
      this.businessSubject.next(null);
      return null;
    }

    // First check owned business
    const { data: owned } = await this.supabase.client
      .from('businesses')
      .select('*')
      .eq('owner_id', uid)
      .order('created_at', { ascending: true })
      .limit(1)
      .maybeSingle();

    if (owned) {
      this.businessSubject.next(owned as Business);
      return owned as Business;
    }

    // Fallback: check assigned membership (for staff/managers)
    const { data: membership } = await this.supabase.client
      .from('business_members')
      .select('business_id')
      .eq('user_id', uid)
      .eq('is_active', true)
      .limit(1)
      .maybeSingle();

    if (membership?.business_id) {
      const { data: biz } = await this.supabase.client
        .from('businesses')
        .select('*')
        .eq('id', membership.business_id)
        .maybeSingle();

      if (biz) {
        this.businessSubject.next(biz as Business);
        return biz as Business;
      }
    }

    this.businessSubject.next(null);
    return null;
  }

  async signUpOwner(params: {
    email: string;
    password: string;
    fullName: string;
    phone?: string;
  }): Promise<ApiResult<{ needsEmailConfirmation: boolean }>> {
    if (!this.supabase.isConfigured) {
      return {
        data: null,
        error: 'Supabase credentials are not configured yet. See SUPABASE_SETUP.md to connect your project.'
      };
    }

    try {
      const { data, error } = await this.supabase.client.auth.signUp({
        email: params.email.trim(),
        password: params.password,
        options: {
          data: {
            full_name: params.fullName.trim(),
            phone: params.phone?.trim() || null,
            role: 'business_owner'
          }
        }
      });

      if (error) {
        return { data: null, error: this.supabase.formatError(error) };
      }

      if (data.session?.user) {
        this.sessionSubject.next(data.session);
        await this.loadUserContext(data.session.user.id);
      }

      return {
        data: { needsEmailConfirmation: !data.session },
        error: null
      };
    } catch (err) {
      return { data: null, error: this.supabase.formatError(err) };
    }
  }

  async signIn(email: string, password: string): Promise<ApiResult<Profile | null>> {
    if (!this.supabase.isConfigured) {
      return {
        data: null,
        error: 'Supabase credentials are not configured yet. See SUPABASE_SETUP.md to connect your project.'
      };
    }

    try {
      const { data, error } = await this.supabase.client.auth.signInWithPassword({
        email: email.trim(),
        password
      });

      if (error) {
        return { data: null, error: this.supabase.formatError(error) };
      }

      this.sessionSubject.next(data.session);
      if (data.user) {
        await this.loadUserContext(data.user.id);
      }

      return { data: this.profile, error: null };
    } catch (err) {
      return { data: null, error: this.supabase.formatError(err) };
    }
  }

  async signOut(): Promise<void> {
    if (this.supabase.isConfigured) {
      await this.supabase.client.auth.signOut();
    }
    this.sessionSubject.next(null);
    this.profileSubject.next(null);
    this.businessSubject.next(null);
  }

  async sendPasswordReset(email: string): Promise<ApiResult<boolean>> {
    if (!this.supabase.isConfigured) {
      return {
        data: null,
        error: 'Supabase credentials are not configured yet. See SUPABASE_SETUP.md.'
      };
    }

    try {
      const redirectTo = buildAppUrl('/auth/reset-password', environment.appUrl);
      const { error } = await this.supabase.client.auth.resetPasswordForEmail(email.trim(), {
        redirectTo
      });
      if (error) {
        return { data: null, error: this.supabase.formatError(error) };
      }
      return { data: true, error: null };
    } catch (err) {
      return { data: null, error: this.supabase.formatError(err) };
    }
  }

  async updatePassword(newPassword: string): Promise<ApiResult<boolean>> {
    if (!this.supabase.isConfigured) {
      return { data: null, error: 'Supabase credentials are not configured yet.' };
    }

    try {
      const { error } = await this.supabase.client.auth.updateUser({ password: newPassword });
      if (error) {
        return { data: null, error: this.supabase.formatError(error) };
      }
      return { data: true, error: null };
    } catch (err) {
      return { data: null, error: this.supabase.formatError(err) };
    }
  }

  async updateProfile(updates: { full_name: string; phone?: string | null }): Promise<ApiResult<Profile>> {
    if (!this.supabase.isConfigured || !this.user) {
      return { data: null, error: 'You must be signed in to update your profile.' };
    }

    try {
      const { data, error } = await this.supabase.client
        .from('profiles')
        .update({
          full_name: updates.full_name.trim(),
          phone: updates.phone?.trim() || null
        })
        .eq('id', this.user.id)
        .select('*')
        .single();

      if (error) {
        return { data: null, error: this.supabase.formatError(error) };
      }
      const profile = data as Profile;
      this.profileSubject.next(profile);
      return { data: profile, error: null };
    } catch (err) {
      return { data: null, error: this.supabase.formatError(err) };
    }
  }

  getDefaultRouteForRole(): string {
    if (this.role === 'super_admin') {
      return '/admin';
    }
    if (this.role === 'staff') {
      return '/staff';
    }
    if (!this.activeBusiness || !this.activeBusiness.onboarding_completed) {
      return '/onboarding';
    }
    return '/dashboard';
  }
}
