import { Injectable } from '@angular/core';
import { createClient, SupabaseClient } from '@supabase/supabase-js';
import { environment } from '../../../environments/environment';

@Injectable({ providedIn: 'root' })
export class SupabaseService {
  readonly isConfigured: boolean;
  private readonly clientInstance: SupabaseClient | null = null;

  constructor() {
    const url = environment.supabase.url?.trim() || '';
    const key = environment.supabase.anonKey?.trim() || '';

    this.isConfigured =
      url.startsWith('https://') &&
      !url.includes('YOUR_PROJECT_REF') &&
      key.length > 20 &&
      !key.includes('YOUR_SUPABASE_ANON');

    if (this.isConfigured) {
      this.clientInstance = createClient(url, key, {
        auth: {
          persistSession: true,
          autoRefreshToken: true,
          detectSessionInUrl: true
        }
      });
    }
  }

  get client(): SupabaseClient {
    if (!this.clientInstance) {
      throw new Error(
        'Supabase is not configured yet. Add your project URL and anon key to src/environments/environment.ts (see SUPABASE_SETUP.md).'
      );
    }
    return this.clientInstance;
  }

  get maybeClient(): SupabaseClient | null {
    return this.clientInstance;
  }

  formatError(err: unknown): string {
    if (!err) {
      return 'An unexpected error occurred.';
    }
    if (typeof err === 'string') {
      return err;
    }
    if (typeof err === 'object' && 'message' in err) {
      const msg = String((err as { message: unknown }).message);
      if (msg.includes('uq_customer_business_mobile') || msg.includes('duplicate key')) {
        return 'A customer with this mobile number is already registered in this business.';
      }
      if (msg.includes('Invalid login credentials')) {
        return 'Incorrect email or password. Please try again.';
      }
      if (msg.includes('Email not confirmed')) {
        return 'Please verify your email address before signing in.';
      }
      return msg;
    }
    return 'An unexpected error occurred.';
  }
}
