import { Injectable } from '@angular/core';
import { ApiResult, BusinessMember, MemberRole } from '../models/domain.models';
import { AuthService } from './auth.service';
import { SupabaseService } from './supabase.service';

@Injectable({ providedIn: 'root' })
export class StaffService {
  constructor(
    private readonly supabase: SupabaseService,
    private readonly auth: AuthService
  ) {}

  async getStaffMembers(businessId: string): Promise<ApiResult<BusinessMember[]>> {
    if (!this.supabase.isConfigured) {
      return { data: [], error: null };
    }
    try {
      const [membersRes, txRes] = await Promise.all([
        this.supabase.client
          .from('business_members')
          .select('*')
          .eq('business_id', businessId)
          .order('created_at', { ascending: true }),
        this.supabase.client
          .from('loyalty_transactions')
          .select('staff_id')
          .eq('business_id', businessId)
          .eq('type', 'stamp_issued')
      ]);

      if (membersRes.error) {
        return { data: null, error: this.supabase.formatError(membersRes.error) };
      }

      const counts = new Map<string, number>();
      ((txRes.data ?? []) as Array<{ staff_id: string | null }>).forEach(t => {
        if (t.staff_id) {
          counts.set(t.staff_id, (counts.get(t.staff_id) ?? 0) + 1);
        }
      });

      const enriched = ((membersRes.data ?? []) as BusinessMember[]).map(m => ({
        ...m,
        stamps_issued_count: m.user_id ? counts.get(m.user_id) ?? 0 : 0
      }));

      return { data: enriched, error: null };
    } catch (err) {
      return { data: null, error: this.supabase.formatError(err) };
    }
  }

  async addStaffMember(params: {
    businessId: string;
    displayName: string;
    email: string;
    role: MemberRole;
  }): Promise<ApiResult<BusinessMember>> {
    if (!this.supabase.isConfigured) {
      return { data: null, error: 'Supabase is not configured yet.' };
    }
    try {
      // If user already has a profile with this email, link user_id automatically
      const { data: existingProfile } = await this.supabase.client
        .from('profiles')
        .select('id')
        .ilike('email', params.email.trim())
        .maybeSingle();

      const { data, error } = await this.supabase.client
        .from('business_members')
        .insert({
          business_id: params.businessId,
          user_id: existingProfile?.id ?? null,
          invited_email: params.email.trim().toLowerCase(),
          display_name: params.displayName.trim(),
          role: params.role,
          is_active: true,
          invited_by: this.auth.user?.id ?? null
        })
        .select('*')
        .single();

      if (error) {
        return { data: null, error: this.supabase.formatError(error) };
      }
      return { data: data as BusinessMember, error: null };
    } catch (err) {
      return { data: null, error: this.supabase.formatError(err) };
    }
  }

  async updateStaffMember(
    memberId: string,
    updates: Partial<Pick<BusinessMember, 'role' | 'is_active' | 'display_name'>>
  ): Promise<ApiResult<BusinessMember>> {
    if (!this.supabase.isConfigured) {
      return { data: null, error: 'Supabase is not configured yet.' };
    }
    try {
      const { data, error } = await this.supabase.client
        .from('business_members')
        .update(updates)
        .eq('id', memberId)
        .select('*')
        .single();

      if (error) {
        return { data: null, error: this.supabase.formatError(error) };
      }
      return { data: data as BusinessMember, error: null };
    } catch (err) {
      return { data: null, error: this.supabase.formatError(err) };
    }
  }
}
