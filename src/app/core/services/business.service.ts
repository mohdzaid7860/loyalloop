import { Injectable } from '@angular/core';
import { ApiResult, Business, CardTheme } from '../models/domain.models';
import { AuthService } from './auth.service';
import { SupabaseService } from './supabase.service';

export interface OnboardingPayload {
  name: string;
  category: string;
  ownerName: string;
  phone: string;
  email: string;
  address: string;
  logoUrl?: string | null;
  brandColor: string;
  cardTheme: CardTheme;
  programName: string;
  requiredStamps: number;
  rewardTitle: string;
  rewardDescription: string;
  rewardValidityDays: number | null;
}

export interface OnboardingResult {
  business_id: string;
  slug: string;
  program_id: string;
  registration_qr_token: string;
}

@Injectable({ providedIn: 'root' })
export class BusinessService {
  constructor(
    private readonly supabase: SupabaseService,
    private readonly auth: AuthService
  ) {}

  async completeOnboarding(payload: OnboardingPayload): Promise<ApiResult<OnboardingResult>> {
    if (!this.supabase.isConfigured) {
      return {
        data: null,
        error: 'Supabase is not configured yet. Connect your project to save onboarding data.'
      };
    }

    try {
      const { data, error } = await this.supabase.client.rpc('complete_business_onboarding', {
        p_name: payload.name,
        p_category: payload.category,
        p_owner_name: payload.ownerName,
        p_phone: payload.phone,
        p_email: payload.email,
        p_address: payload.address,
        p_logo_url: payload.logoUrl ?? null,
        p_brand_color: payload.brandColor,
        p_card_theme: payload.cardTheme,
        p_program_name: payload.programName,
        p_required_stamps: payload.requiredStamps,
        p_reward_title: payload.rewardTitle,
        p_reward_description: payload.rewardDescription,
        p_reward_validity_days: payload.rewardValidityDays
      });

      if (error) {
        return { data: null, error: this.supabase.formatError(error) };
      }

      await this.auth.refreshActiveBusiness();
      return { data: data as OnboardingResult, error: null };
    } catch (err) {
      return { data: null, error: this.supabase.formatError(err) };
    }
  }

  async updateBusiness(
    businessId: string,
    updates: Partial<
      Pick<
        Business,
        | 'name'
        | 'category'
        | 'owner_name'
        | 'phone'
        | 'email'
        | 'address'
        | 'logo_url'
        | 'brand_color'
        | 'card_theme'
      >
    >
  ): Promise<ApiResult<Business>> {
    if (!this.supabase.isConfigured) {
      return { data: null, error: 'Supabase is not configured yet.' };
    }

    try {
      const { data, error } = await this.supabase.client
        .from('businesses')
        .update(updates)
        .eq('id', businessId)
        .select('*')
        .single();

      if (error) {
        return { data: null, error: this.supabase.formatError(error) };
      }

      await this.auth.refreshActiveBusiness();
      return { data: data as Business, error: null };
    } catch (err) {
      return { data: null, error: this.supabase.formatError(err) };
    }
  }

  async uploadLogo(file: File): Promise<ApiResult<string>> {
    if (!this.supabase.isConfigured) {
      return { data: null, error: 'Supabase Storage requires project credentials.' };
    }
    const userId = this.auth.user?.id;
    if (!userId) {
      return { data: null, error: 'Please sign in before uploading a logo.' };
    }
    if (file.size > 2 * 1024 * 1024) {
      return { data: null, error: 'Logo image must be smaller than 2 MB.' };
    }
    const allowed = ['image/png', 'image/jpeg', 'image/webp', 'image/svg+xml'];
    if (!allowed.includes(file.type)) {
      return { data: null, error: 'Please upload a PNG, JPG, WEBP, or SVG image.' };
    }

    try {
      const ext = file.name.split('.').pop()?.toLowerCase() || 'png';
      const path = `${userId}/logo-${Date.now()}.${ext}`;
      const { error } = await this.supabase.client.storage
        .from('business-logos')
        .upload(path, file, { upsert: true, cacheControl: '3600' });

      if (error) {
        return { data: null, error: this.supabase.formatError(error) };
      }

      const { data: pub } = this.supabase.client.storage
        .from('business-logos')
        .getPublicUrl(path);

      return { data: pub.publicUrl, error: null };
    } catch (err) {
      return { data: null, error: this.supabase.formatError(err) };
    }
  }
}
