import { Injectable } from '@angular/core';
import { ApiResult, Business, PlatformStats, Profile } from '../models/domain.models';
import { SupabaseService } from './supabase.service';

@Injectable({ providedIn: 'root' })
export class AdminService {
  constructor(private readonly supabase: SupabaseService) {}

  async getPlatformStats(): Promise<ApiResult<PlatformStats>> {
    if (!this.supabase.isConfigured) {
      return {
        data: {
          total_businesses: 0,
          active_businesses: 0,
          total_customers: 0,
          total_staff: 0,
          total_transactions: 0,
          total_rewards_redeemed: 0
        },
        error: null
      };
    }
    try {
      const { data, error } = await this.supabase.client.rpc('get_platform_stats');
      if (error) {
        return { data: null, error: this.supabase.formatError(error) };
      }
      return { data: data as PlatformStats, error: null };
    } catch (err) {
      return { data: null, error: this.supabase.formatError(err) };
    }
  }

  async getAllBusinesses(): Promise<ApiResult<Business[]>> {
    if (!this.supabase.isConfigured) {
      return { data: [], error: null };
    }
    try {
      const { data, error } = await this.supabase.client
        .from('businesses')
        .select('*')
        .order('created_at', { ascending: false });

      if (error) {
        return { data: null, error: this.supabase.formatError(error) };
      }
      return { data: (data ?? []) as Business[], error: null };
    } catch (err) {
      return { data: null, error: this.supabase.formatError(err) };
    }
  }

  async setBusinessActive(businessId: string, isActive: boolean): Promise<ApiResult<Business>> {
    if (!this.supabase.isConfigured) {
      return { data: null, error: 'Supabase is not configured yet.' };
    }
    try {
      const { data, error } = await this.supabase.client
        .from('businesses')
        .update({ is_active: isActive })
        .eq('id', businessId)
        .select('*')
        .single();

      if (error) {
        return { data: null, error: this.supabase.formatError(error) };
      }
      return { data: data as Business, error: null };
    } catch (err) {
      return { data: null, error: this.supabase.formatError(err) };
    }
  }

  async getAllProfiles(): Promise<ApiResult<Profile[]>> {
    if (!this.supabase.isConfigured) {
      return { data: [], error: null };
    }
    try {
      const { data, error } = await this.supabase.client
        .from('profiles')
        .select('*')
        .order('created_at', { ascending: false });

      if (error) {
        return { data: null, error: this.supabase.formatError(error) };
      }
      return { data: (data ?? []) as Profile[], error: null };
    } catch (err) {
      return { data: null, error: this.supabase.formatError(err) };
    }
  }

  async setUserActive(userId: string, isActive: boolean): Promise<ApiResult<Profile>> {
    if (!this.supabase.isConfigured) {
      return { data: null, error: 'Supabase is not configured yet.' };
    }
    try {
      const { data, error } = await this.supabase.client
        .from('profiles')
        .update({ is_active: isActive })
        .eq('id', userId)
        .select('*')
        .single();

      if (error) {
        return { data: null, error: this.supabase.formatError(error) };
      }
      return { data: data as Profile, error: null };
    } catch (err) {
      return { data: null, error: this.supabase.formatError(err) };
    }
  }
}
