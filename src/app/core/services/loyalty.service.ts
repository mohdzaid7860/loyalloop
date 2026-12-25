import { Injectable } from '@angular/core';
import { environment } from '../../../environments/environment';
import {
  ApiResult,
  CardTheme,
  Customer,
  CustomerCardView,
  DashboardStats,
  LoyaltyCard,
  LoyaltyProgram,
  LoyaltyTransaction,
  QrToken,
  RedeemActionResult,
  RegistrationBusinessInfo,
  Reward,
  StampActionResult
} from '../models/domain.models';
import { generateIdempotencyKey } from '../utils/loyalty-logic';
import { SupabaseService } from './supabase.service';

@Injectable({ providedIn: 'root' })
export class LoyaltyService {
  constructor(private readonly supabase: SupabaseService) {}

  async getActiveProgram(businessId: string): Promise<ApiResult<LoyaltyProgram | null>> {
    if (!this.supabase.isConfigured) {
      return { data: null, error: null };
    }
    try {
      const { data, error } = await this.supabase.client
        .from('loyalty_programs')
        .select('*')
        .eq('business_id', businessId)
        .eq('is_active', true)
        .maybeSingle();

      if (error) {
        return { data: null, error: this.supabase.formatError(error) };
      }
      return { data: (data as LoyaltyProgram) ?? null, error: null };
    } catch (err) {
      return { data: null, error: this.supabase.formatError(err) };
    }
  }

  async updateProgram(
    programId: string,
    updates: {
      name: string;
      description?: string;
      required_stamps: number;
      reward_title: string;
      reward_description: string;
      reward_validity_days: number | null;
      card_theme: CardTheme;
    }
  ): Promise<ApiResult<LoyaltyProgram>> {
    if (!this.supabase.isConfigured) {
      return { data: null, error: 'Supabase is not configured yet.' };
    }
    try {
      const { data, error } = await this.supabase.client
        .from('loyalty_programs')
        .update(updates)
        .eq('id', programId)
        .select('*')
        .single();

      if (error) {
        return { data: null, error: this.supabase.formatError(error) };
      }
      return { data: data as LoyaltyProgram, error: null };
    } catch (err) {
      return { data: null, error: this.supabase.formatError(err) };
    }
  }

  async getBusinessRegistrationQr(businessId: string): Promise<ApiResult<QrToken | null>> {
    if (!this.supabase.isConfigured) {
      return { data: null, error: null };
    }
    try {
      const { data, error } = await this.supabase.client
        .from('qr_tokens')
        .select('*')
        .eq('business_id', businessId)
        .eq('token_type', 'business_registration')
        .eq('is_active', true)
        .order('created_at', { ascending: false })
        .limit(1)
        .maybeSingle();

      if (error) {
        return { data: null, error: this.supabase.formatError(error) };
      }
      return { data: (data as QrToken) ?? null, error: null };
    } catch (err) {
      return { data: null, error: this.supabase.formatError(err) };
    }
  }

  async regenerateBusinessQr(businessId: string): Promise<ApiResult<QrToken>> {
    if (!this.supabase.isConfigured) {
      return { data: null, error: 'Supabase is not configured yet.' };
    }
    try {
      await this.supabase.client
        .from('qr_tokens')
        .update({ is_active: false })
        .eq('business_id', businessId)
        .eq('token_type', 'business_registration')
        .eq('is_active', true);

      const { data, error } = await this.supabase.client
        .from('qr_tokens')
        .insert({
          business_id: businessId,
          customer_id: null,
          token_type: 'business_registration',
          token_hash: 'pending'
        })
        .select('*')
        .single();

      if (error) {
        return { data: null, error: this.supabase.formatError(error) };
      }
      return { data: data as QrToken, error: null };
    } catch (err) {
      return { data: null, error: this.supabase.formatError(err) };
    }
  }

  async getDashboardStats(businessId: string): Promise<ApiResult<DashboardStats>> {
    if (!this.supabase.isConfigured) {
      return {
        data: {
          totalCustomers: 0,
          totalVisits: 0,
          totalStampsIssued: 0,
          rewardsUnlocked: 0,
          rewardsRedeemed: 0,
          returningCustomers: 0
        },
        error: null
      };
    }

    try {
      const [customersRes, cardsRes, txRes, rewardsRes] = await Promise.all([
        this.supabase.client
          .from('customers')
          .select('id', { count: 'exact', head: true })
          .eq('business_id', businessId),
        this.supabase.client
          .from('loyalty_cards')
          .select('total_visits, total_stamps_earned, rewards_unlocked, rewards_redeemed')
          .eq('business_id', businessId),
        this.supabase.client
          .from('loyalty_transactions')
          .select('id', { count: 'exact', head: true })
          .eq('business_id', businessId)
          .eq('type', 'stamp_issued'),
        this.supabase.client
          .from('rewards')
          .select('status')
          .eq('business_id', businessId)
      ]);

      const cards = (cardsRes.data ?? []) as Array<
        Pick<LoyaltyCard, 'total_visits' | 'total_stamps_earned' | 'rewards_unlocked' | 'rewards_redeemed'>
      >;
      const rewards = (rewardsRes.data ?? []) as Array<{ status: string }>;

      const totalVisits = cards.reduce((sum, c) => sum + (c.total_visits || 0), 0);
      const returningCustomers = cards.filter(c => (c.total_visits || 0) >= 2).length;
      const rewardsUnlocked = rewards.filter(r => r.status === 'unlocked' || r.status === 'redeemed').length;
      const rewardsRedeemed = rewards.filter(r => r.status === 'redeemed').length;

      return {
        data: {
          totalCustomers: customersRes.count ?? 0,
          totalVisits,
          totalStampsIssued: txRes.count ?? 0,
          rewardsUnlocked,
          rewardsRedeemed,
          returningCustomers
        },
        error: null
      };
    } catch (err) {
      return { data: null, error: this.supabase.formatError(err) };
    }
  }

  async getCustomers(businessId: string): Promise<ApiResult<Customer[]>> {
    if (!this.supabase.isConfigured) {
      return { data: [], error: null };
    }
    try {
      const [custRes, cardRes, qrRes, rewRes] = await Promise.all([
        this.supabase.client
          .from('customers')
          .select('*')
          .eq('business_id', businessId)
          .order('created_at', { ascending: false }),
        this.supabase.client
          .from('loyalty_cards')
          .select('*')
          .eq('business_id', businessId),
        this.supabase.client
          .from('qr_tokens')
          .select('customer_id, public_token')
          .eq('business_id', businessId)
          .eq('token_type', 'customer_card')
          .eq('is_active', true),
        this.supabase.client
          .from('rewards')
          .select('*')
          .eq('business_id', businessId)
          .eq('status', 'unlocked')
      ]);

      if (custRes.error) {
        return { data: null, error: this.supabase.formatError(custRes.error) };
      }

      const cardMap = new Map<string, LoyaltyCard>();
      ((cardRes.data ?? []) as LoyaltyCard[]).forEach(c => cardMap.set(c.customer_id, c));

      const tokenMap = new Map<string, string>();
      ((qrRes.data ?? []) as Array<{ customer_id: string; public_token: string }>).forEach(t => {
        if (t.customer_id) {
          tokenMap.set(t.customer_id, t.public_token);
        }
      });

      const rewardMap = new Map<string, Reward>();
      ((rewRes.data ?? []) as Reward[]).forEach(r => rewardMap.set(r.customer_id, r));

      const enriched = ((custRes.data ?? []) as Customer[]).map(c => ({
        ...c,
        card: cardMap.get(c.id) ?? null,
        card_token: tokenMap.get(c.id) ?? null,
        active_reward: rewardMap.get(c.id) ?? null
      }));

      return { data: enriched, error: null };
    } catch (err) {
      return { data: null, error: this.supabase.formatError(err) };
    }
  }

  async getCustomerDetail(
    businessId: string,
    customerId: string
  ): Promise<
    ApiResult<{
      customer: Customer;
      transactions: LoyaltyTransaction[];
      rewards: Reward[];
    }>
  > {
    if (!this.supabase.isConfigured) {
      return { data: null, error: 'Supabase is not configured yet.' };
    }
    try {
      const [custRes, cardRes, qrRes, txRes, rewRes] = await Promise.all([
        this.supabase.client
          .from('customers')
          .select('*')
          .eq('business_id', businessId)
          .eq('id', customerId)
          .single(),
        this.supabase.client
          .from('loyalty_cards')
          .select('*')
          .eq('customer_id', customerId)
          .maybeSingle(),
        this.supabase.client
          .from('qr_tokens')
          .select('public_token')
          .eq('customer_id', customerId)
          .eq('token_type', 'customer_card')
          .eq('is_active', true)
          .maybeSingle(),
        this.supabase.client
          .from('loyalty_transactions')
          .select('*')
          .eq('customer_id', customerId)
          .order('created_at', { ascending: false }),
        this.supabase.client
          .from('rewards')
          .select('*')
          .eq('customer_id', customerId)
          .order('unlocked_at', { ascending: false })
      ]);

      if (custRes.error) {
        return { data: null, error: this.supabase.formatError(custRes.error) };
      }

      const rewards = (rewRes.data ?? []) as Reward[];
      const activeReward = rewards.find(r => r.status === 'unlocked') ?? null;

      return {
        data: {
          customer: {
            ...(custRes.data as Customer),
            card: (cardRes.data as LoyaltyCard) ?? null,
            card_token: (qrRes.data as { public_token: string } | null)?.public_token ?? null,
            active_reward: activeReward
          },
          transactions: (txRes.data ?? []) as LoyaltyTransaction[],
          rewards
        },
        error: null
      };
    } catch (err) {
      return { data: null, error: this.supabase.formatError(err) };
    }
  }

  async registerCustomerByStaff(params: {
    businessId: string;
    fullName: string;
    mobile: string;
    email?: string;
    marketingConsent: boolean;
  }): Promise<ApiResult<{ customer_id: string; customer_code: string; card_token: string }>> {
    if (!this.supabase.isConfigured) {
      return { data: null, error: 'Supabase is not configured yet.' };
    }
    try {
      const { data, error } = await this.supabase.client.rpc('register_customer_by_staff', {
        p_business_id: params.businessId,
        p_full_name: params.fullName,
        p_mobile: params.mobile,
        p_email: params.email || null,
        p_marketing_consent: params.marketingConsent
      });
      if (error) {
        return { data: null, error: this.supabase.formatError(error) };
      }
      return {
        data: data as { customer_id: string; customer_code: string; card_token: string },
        error: null
      };
    } catch (err) {
      return { data: null, error: this.supabase.formatError(err) };
    }
  }

  async getTransactions(businessId: string, limit = 100): Promise<ApiResult<LoyaltyTransaction[]>> {
    if (!this.supabase.isConfigured) {
      return { data: [], error: null };
    }
    try {
      const { data, error } = await this.supabase.client
        .from('loyalty_transactions')
        .select('*, customers(full_name, customer_code)')
        .eq('business_id', businessId)
        .order('created_at', { ascending: false })
        .limit(limit);

      if (error) {
        return { data: null, error: this.supabase.formatError(error) };
      }

      const mapped = (data ?? []).map((row: Record<string, unknown>) => {
        const cust = row['customers'] as { full_name?: string; customer_code?: string } | null;
        return {
          ...(row as unknown as LoyaltyTransaction),
          customer_name: cust?.full_name ?? 'Unknown',
          customer_code: cust?.customer_code ?? '—'
        };
      });

      return { data: mapped, error: null };
    } catch (err) {
      return { data: null, error: this.supabase.formatError(err) };
    }
  }

  async getRewards(businessId: string): Promise<ApiResult<Reward[]>> {
    if (!this.supabase.isConfigured) {
      return { data: [], error: null };
    }
    try {
      const { data, error } = await this.supabase.client
        .from('rewards')
        .select('*, customers(full_name, customer_code)')
        .eq('business_id', businessId)
        .order('unlocked_at', { ascending: false });

      if (error) {
        return { data: null, error: this.supabase.formatError(error) };
      }

      const mapped = (data ?? []).map((row: Record<string, unknown>) => {
        const cust = row['customers'] as { full_name?: string; customer_code?: string } | null;
        return {
          ...(row as unknown as Reward),
          customer_name: cust?.full_name ?? 'Unknown',
          customer_code: cust?.customer_code ?? '—'
        };
      });

      return { data: mapped, error: null };
    } catch (err) {
      return { data: null, error: this.supabase.formatError(err) };
    }
  }

  // ---- Public QR registration & customer digital card ----

  async getRegistrationBusinessByToken(token: string): Promise<ApiResult<RegistrationBusinessInfo | null>> {
    if (!this.supabase.isConfigured) {
      return { data: null, error: 'Supabase is not configured yet.' };
    }
    try {
      const { data, error } = await this.supabase.client.rpc('get_registration_business_by_token', {
        p_token: token
      });
      if (error) {
        return { data: null, error: this.supabase.formatError(error) };
      }
      return { data: (data as RegistrationBusinessInfo) ?? null, error: null };
    } catch (err) {
      return { data: null, error: this.supabase.formatError(err) };
    }
  }

  async registerCustomerByQr(params: {
    businessQrToken: string;
    fullName: string;
    mobile: string;
    email?: string;
    marketingConsent: boolean;
  }): Promise<
    ApiResult<{
      customer_id: string;
      customer_code: string;
      card_token: string;
      already_registered: boolean;
    }>
  > {
    if (!this.supabase.isConfigured) {
      return { data: null, error: 'Supabase is not configured yet.' };
    }
    try {
      if (environment.features.useEdgeFunctions) {
        const { data, error } = await this.supabase.client.functions.invoke('register-customer', {
          body: {
            business_qr_token: params.businessQrToken,
            full_name: params.fullName,
            mobile: params.mobile,
            email: params.email || null,
            marketing_consent: params.marketingConsent
          }
        });
        if (error) {
          return { data: null, error: this.supabase.formatError(error) };
        }
        return { data, error: null };
      }

      const { data, error } = await this.supabase.client.rpc('register_customer_by_qr', {
        p_business_qr_token: params.businessQrToken,
        p_full_name: params.fullName,
        p_mobile: params.mobile,
        p_email: params.email || null,
        p_marketing_consent: params.marketingConsent
      });
      if (error) {
        return { data: null, error: this.supabase.formatError(error) };
      }
      return { data, error: null };
    } catch (err) {
      return { data: null, error: this.supabase.formatError(err) };
    }
  }

  async getCustomerCardByToken(cardToken: string): Promise<ApiResult<CustomerCardView | null>> {
    if (!this.supabase.isConfigured) {
      return { data: null, error: 'Supabase is not configured yet.' };
    }
    try {
      const { data, error } = await this.supabase.client.rpc('get_customer_card_by_token', {
        p_card_token: cardToken
      });
      if (error) {
        return { data: null, error: this.supabase.formatError(error) };
      }
      return { data: (data as CustomerCardView) ?? null, error: null };
    } catch (err) {
      return { data: null, error: this.supabase.formatError(err) };
    }
  }

  // ---- Staff scanner & atomic loyalty mutations ----

  async lookupCustomerForStaff(cardToken: string): Promise<ApiResult<CustomerCardView>> {
    if (!this.supabase.isConfigured) {
      return { data: null, error: 'Supabase is not configured yet.' };
    }
    try {
      const { data, error } = await this.supabase.client.rpc('lookup_customer_for_staff', {
        p_card_token: cardToken
      });
      if (error) {
        return { data: null, error: this.supabase.formatError(error) };
      }
      return { data: data as CustomerCardView, error: null };
    } catch (err) {
      return { data: null, error: this.supabase.formatError(err) };
    }
  }

  async issueStamp(
    customerId: string,
    note = 'Completed paid haircut',
    idempotencyKey?: string
  ): Promise<ApiResult<StampActionResult>> {
    if (!this.supabase.isConfigured) {
      return { data: null, error: 'Supabase is not configured yet.' };
    }
    const key = idempotencyKey ?? generateIdempotencyKey('stamp');
    try {
      if (environment.features.useEdgeFunctions) {
        const { data, error } = await this.supabase.client.functions.invoke('issue-stamp', {
          body: { customer_id: customerId, idempotency_key: key, note }
        });
        if (error) {
          return { data: null, error: this.supabase.formatError(error) };
        }
        return { data: data as StampActionResult, error: null };
      }

      const { data, error } = await this.supabase.client.rpc('issue_stamp_atomic', {
        p_customer_id: customerId,
        p_idempotency_key: key,
        p_note: note
      });
      if (error) {
        return { data: null, error: this.supabase.formatError(error) };
      }
      return { data: data as StampActionResult, error: null };
    } catch (err) {
      return { data: null, error: this.supabase.formatError(err) };
    }
  }

  async redeemReward(
    rewardId: string,
    notes = 'Redeemed free haircut',
    idempotencyKey?: string
  ): Promise<ApiResult<RedeemActionResult>> {
    if (!this.supabase.isConfigured) {
      return { data: null, error: 'Supabase is not configured yet.' };
    }
    const key = idempotencyKey ?? generateIdempotencyKey('redeem');
    try {
      if (environment.features.useEdgeFunctions) {
        const { data, error } = await this.supabase.client.functions.invoke('redeem-reward', {
          body: { reward_id: rewardId, idempotency_key: key, notes }
        });
        if (error) {
          return { data: null, error: this.supabase.formatError(error) };
        }
        return { data: data as RedeemActionResult, error: null };
      }

      const { data, error } = await this.supabase.client.rpc('redeem_reward_atomic', {
        p_reward_id: rewardId,
        p_idempotency_key: key,
        p_notes: notes
      });
      if (error) {
        return { data: null, error: this.supabase.formatError(error) };
      }
      return { data: data as RedeemActionResult, error: null };
    } catch (err) {
      return { data: null, error: this.supabase.formatError(err) };
    }
  }
}
