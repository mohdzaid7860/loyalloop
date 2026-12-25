export type UserRole = 'super_admin' | 'business_owner' | 'staff';
export type MemberRole = 'owner' | 'manager' | 'staff';
export type CardTheme =
  | 'indigo_wave'
  | 'midnight_gold'
  | 'emerald_fresh'
  | 'sunset_glow'
  | 'ocean_frost';
export type CardStatus = 'active' | 'reward_unlocked' | 'suspended';
export type TransactionType =
  | 'stamp_issued'
  | 'reward_unlocked'
  | 'reward_redeemed'
  | 'stamp_adjustment';
export type RewardStatus = 'unlocked' | 'redeemed' | 'expired';
export type QrTokenType = 'business_registration' | 'customer_card';

export interface CardThemeOption {
  id: CardTheme;
  name: string;
  tagline: string;
  bgClass: string;
  accentColor: string;
  stampActiveBg: string;
  stampActiveText: string;
  textColor: string;
  mutedTextColor: string;
  badgeBg: string;
}

export const CARD_THEMES: CardThemeOption[] = [
  {
    id: 'indigo_wave',
    name: 'Indigo Wave',
    tagline: 'Modern signature gradient',
    bgClass: 'bg-gradient-to-br from-[#5145CD] via-[#6D28D9] to-[#06B6D4]',
    accentColor: '#22D3EE',
    stampActiveBg: 'bg-white',
    stampActiveText: 'text-[#5145CD]',
    textColor: 'text-white',
    mutedTextColor: 'text-indigo-100',
    badgeBg: 'bg-white/20 text-white'
  },
  {
    id: 'midnight_gold',
    name: 'Midnight Gold',
    tagline: 'Luxury barbershop edition',
    bgClass: 'bg-gradient-to-br from-[#0F172A] via-[#1E293B] to-[#334155]',
    accentColor: '#F59E0B',
    stampActiveBg: 'bg-gradient-to-br from-amber-300 to-amber-500',
    stampActiveText: 'text-slate-900',
    textColor: 'text-white',
    mutedTextColor: 'text-amber-100/80',
    badgeBg: 'bg-amber-400/20 text-amber-300'
  },
  {
    id: 'emerald_fresh',
    name: 'Emerald Studio',
    tagline: 'Crisp organic salon vibe',
    bgClass: 'bg-gradient-to-br from-[#047857] via-[#059669] to-[#06B6D4]',
    accentColor: '#6EE7B7',
    stampActiveBg: 'bg-white',
    stampActiveText: 'text-emerald-700',
    textColor: 'text-white',
    mutedTextColor: 'text-emerald-50/90',
    badgeBg: 'bg-white/20 text-white'
  },
  {
    id: 'sunset_glow',
    name: 'Velvet Sunset',
    tagline: 'Warm boutique energy',
    bgClass: 'bg-gradient-to-br from-[#BE185D] via-[#9333EA] to-[#F97316]',
    accentColor: '#FDE68A',
    stampActiveBg: 'bg-white',
    stampActiveText: 'text-fuchsia-700',
    textColor: 'text-white',
    mutedTextColor: 'text-pink-100/90',
    badgeBg: 'bg-white/20 text-white'
  },
  {
    id: 'ocean_frost',
    name: 'Arctic Frost',
    tagline: 'Clean minimalist slate',
    bgClass: 'bg-gradient-to-br from-white via-[#F1F5F9] to-[#E0E7FF] border border-indigo-100',
    accentColor: '#5145CD',
    stampActiveBg: 'bg-gradient-to-br from-[#5145CD] to-[#8B5CF6]',
    stampActiveText: 'text-white',
    textColor: 'text-[#172033]',
    mutedTextColor: 'text-slate-500',
    badgeBg: 'bg-indigo-100 text-indigo-700'
  }
];

export interface Profile {
  id: string;
  email: string;
  full_name: string;
  phone: string | null;
  avatar_url: string | null;
  role: UserRole;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface Business {
  id: string;
  owner_id: string;
  name: string;
  slug: string;
  category: string;
  owner_name: string;
  phone: string;
  email: string;
  address: string;
  logo_url: string | null;
  brand_color: string;
  card_theme: CardTheme;
  is_active: boolean;
  onboarding_completed: boolean;
  onboarding_step: number;
  created_at: string;
  updated_at: string;
}

export interface BusinessMember {
  id: string;
  business_id: string;
  user_id: string | null;
  invited_email: string | null;
  display_name: string;
  role: MemberRole;
  is_active: boolean;
  invited_by: string | null;
  created_at: string;
  updated_at: string;
  profile?: Partial<Profile>;
  stamps_issued_count?: number;
}

export interface LoyaltyProgram {
  id: string;
  business_id: string;
  name: string;
  description: string;
  program_type: string;
  required_stamps: number;
  reward_title: string;
  reward_description: string;
  reward_validity_days: number | null;
  card_theme: CardTheme;
  is_active: boolean;
  created_by: string | null;
  created_at: string;
  updated_at: string;
}

export interface LoyaltyCard {
  id: string;
  business_id: string;
  customer_id: string;
  program_id: string;
  current_stamps: number;
  total_stamps_earned: number;
  total_visits: number;
  rewards_unlocked: number;
  rewards_redeemed: number;
  cycle_number: number;
  status: CardStatus;
  last_visit_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface Customer {
  id: string;
  business_id: string;
  customer_code: string;
  full_name: string;
  mobile_raw: string;
  mobile_normalized: string;
  email: string | null;
  marketing_consent: boolean;
  is_active: boolean;
  created_at: string;
  updated_at: string;
  card?: LoyaltyCard | null;
  card_token?: string | null;
  active_reward?: Reward | null;
}

export interface LoyaltyTransaction {
  id: string;
  business_id: string;
  customer_id: string;
  card_id: string;
  program_id: string;
  staff_id: string | null;
  type: TransactionType;
  stamps_delta: number;
  previous_stamps: number;
  new_stamps: number;
  cycle_number: number;
  idempotency_key: string;
  note: string | null;
  metadata: Record<string, unknown>;
  created_at: string;
  customer_name?: string;
  customer_code?: string;
  staff_name?: string;
}

export interface Reward {
  id: string;
  business_id: string;
  customer_id: string;
  card_id: string;
  program_id: string;
  cycle_number: number;
  title: string;
  description: string;
  status: RewardStatus;
  unlocked_at: string;
  expires_at: string | null;
  redeemed_at: string | null;
  redeemed_by: string | null;
  created_at: string;
  customer_name?: string;
  customer_code?: string;
}

export interface QrToken {
  id: string;
  business_id: string;
  customer_id: string | null;
  token_type: QrTokenType;
  public_token: string;
  is_active: boolean;
  expires_at: string | null;
  scan_count: number;
  last_scanned_at: string | null;
  created_at: string;
}

export interface AuditLog {
  id: string;
  business_id: string | null;
  actor_user_id: string | null;
  actor_role: string;
  customer_id: string | null;
  entity_type: string;
  entity_id: string | null;
  action: string;
  transaction_type: string | null;
  previous_balance: number | null;
  new_balance: number | null;
  details: Record<string, unknown>;
  created_at: string;
}

export interface CustomerCardView {
  customer_id: string;
  customer_code: string;
  customer_name: string;
  card_token: string;
  business: {
    id: string;
    name: string;
    category: string;
    address: string;
    phone: string;
    logo_url: string | null;
    brand_color: string;
    card_theme: CardTheme;
  };
  program: {
    id: string;
    name: string;
    required_stamps: number;
    reward_title: string;
    reward_description: string;
    card_theme: CardTheme;
  };
  card: {
    id: string;
    current_stamps: number;
    total_stamps_earned: number;
    total_visits: number;
    rewards_unlocked: number;
    rewards_redeemed: number;
    cycle_number: number;
    status: CardStatus;
    last_visit_at: string | null;
  };
  active_reward: {
    id: string;
    title: string;
    description: string;
    status: RewardStatus;
    unlocked_at: string;
    expires_at: string | null;
  } | null;
  transactions: Array<{
    id: string;
    type: TransactionType;
    stamps_delta: number;
    previous_stamps: number;
    new_stamps: number;
    cycle_number: number;
    note: string | null;
    created_at: string;
  }>;
}

export interface RegistrationBusinessInfo {
  business_id: string;
  business_name: string;
  category: string;
  address: string;
  phone: string;
  logo_url: string | null;
  brand_color: string;
  card_theme: CardTheme;
  program_name: string;
  required_stamps: number;
  reward_title: string;
  reward_description: string;
}

export interface DashboardStats {
  totalCustomers: number;
  totalVisits: number;
  totalStampsIssued: number;
  rewardsUnlocked: number;
  rewardsRedeemed: number;
  returningCustomers: number;
}

export interface PlatformStats {
  total_businesses: number;
  active_businesses: number;
  total_customers: number;
  total_staff: number;
  total_transactions: number;
  total_rewards_redeemed: number;
}

export interface ApiResult<T> {
  data: T | null;
  error: string | null;
}

export interface StampActionResult {
  duplicate: boolean;
  transaction_id: string;
  previous_stamps: number;
  new_stamps: number;
  required_stamps?: number;
  reward_unlocked?: boolean;
  reward_id?: string | null;
  cycle_number?: number;
  message: string;
}

export interface RedeemActionResult {
  duplicate: boolean;
  transaction_id: string;
  reward_id?: string;
  previous_stamps?: number;
  new_stamps?: number;
  next_cycle?: number;
  message: string;
}
