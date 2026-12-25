-- =============================================================================
-- LoyalLoop Migration 00001: Initial Multi-Tenant Schema
-- =============================================================================
-- Extensions
CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- -----------------------------------------------------------------------------
-- Utility Functions
-- -----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = public
AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$;

CREATE OR REPLACE FUNCTION public.normalize_mobile(raw_phone TEXT)
RETURNS TEXT
LANGUAGE plpgsql
IMMUTABLE
SET search_path = public
AS $$
DECLARE
  cleaned TEXT;
BEGIN
  IF raw_phone IS NULL THEN
    RETURN '';
  END IF;
  -- Strip spaces, dashes, parentheses, dots; preserve leading '+' if present
  cleaned := regexp_replace(trim(raw_phone), '[^0-9+]', '', 'g');
  IF cleaned LIKE '00%' THEN
    cleaned := '+' || substr(cleaned, 3);
  END IF;
  -- Keep digits only for consistent duplicate matching if no country code mismatch
  cleaned := regexp_replace(cleaned, '[^0-9]', '', 'g');
  -- Strip leading zeros for national numbers (keep at least 7 digits)
  IF length(cleaned) > 10 AND left(cleaned, 1) = '0' THEN
    cleaned := ltrim(cleaned, '0');
  END IF;
  RETURN cleaned;
END;
$$;

CREATE OR REPLACE FUNCTION public.generate_opaque_token(byte_length INT DEFAULT 24)
RETURNS TEXT
LANGUAGE plpgsql
SET search_path = public, extensions
AS $$
BEGIN
  -- URL-safe base64 without padding, cryptographically random
  RETURN translate(
    replace(encode(extensions.gen_random_bytes(byte_length), 'base64'), E'\n', ''),
    '+/=',
    '-_'
  );
END;
$$;

-- -----------------------------------------------------------------------------
-- Enums
-- -----------------------------------------------------------------------------
DO $$ BEGIN
  CREATE TYPE public.user_role AS ENUM ('super_admin', 'business_owner', 'staff');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE public.member_role AS ENUM ('owner', 'manager', 'staff');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE public.card_theme AS ENUM ('indigo_wave', 'midnight_gold', 'emerald_fresh', 'sunset_glow', 'ocean_frost');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE public.card_status AS ENUM ('active', 'reward_unlocked', 'suspended');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE public.transaction_type AS ENUM ('stamp_issued', 'reward_unlocked', 'reward_redeemed', 'stamp_adjustment');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE public.reward_status AS ENUM ('unlocked', 'redeemed', 'expired');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE public.qr_token_type AS ENUM ('business_registration', 'customer_card');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

-- -----------------------------------------------------------------------------
-- 1. profiles (extends auth.users)
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email TEXT NOT NULL,
  full_name TEXT NOT NULL DEFAULT '',
  phone TEXT,
  avatar_url TEXT,
  role public.user_role NOT NULL DEFAULT 'business_owner',
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_profiles_role ON public.profiles(role);
CREATE INDEX IF NOT EXISTS idx_profiles_email ON public.profiles(lower(email));

DROP TRIGGER IF EXISTS trg_profiles_updated_at ON public.profiles;
CREATE TRIGGER trg_profiles_updated_at
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- Prevent privilege escalation: regular users can never change their own role or active status
CREATE OR REPLACE FUNCTION public.prevent_profile_role_escalation()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  caller_role public.user_role;
BEGIN
  IF current_setting('role', true) = 'service_role' OR auth.uid() IS NULL THEN
    RETURN NEW;
  END IF;

  IF NEW.role IS DISTINCT FROM OLD.role OR NEW.is_active IS DISTINCT FROM OLD.is_active THEN
    SELECT role INTO caller_role FROM public.profiles WHERE id = auth.uid();
    IF caller_role IS DISTINCT FROM 'super_admin' THEN
      RAISE EXCEPTION 'Unauthorized: only super admins may change role or account status';
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_profiles_prevent_escalation ON public.profiles;
CREATE TRIGGER trg_profiles_prevent_escalation
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.prevent_profile_role_escalation();

-- Auto-create profile row on auth.users signup (defaults strictly to business_owner)
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.profiles (id, email, full_name, phone, role)
  VALUES (
    NEW.id,
    COALESCE(NEW.email, ''),
    COALESCE(NEW.raw_user_meta_data->>'full_name', split_part(COALESCE(NEW.email, 'user'), '@', 1)),
    NEW.raw_user_meta_data->>'phone',
    -- Never allow client signup metadata to create a super_admin!
    CASE
      WHEN NEW.raw_user_meta_data->>'role' = 'staff' THEN 'staff'::public.user_role
      ELSE 'business_owner'::public.user_role
    END
  )
  ON CONFLICT (id) DO NOTHING;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- -----------------------------------------------------------------------------
-- 2. businesses
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.businesses (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE RESTRICT,
  name TEXT NOT NULL CHECK (char_length(trim(name)) >= 2),
  slug TEXT NOT NULL UNIQUE,
  category TEXT NOT NULL DEFAULT 'Barbershop',
  owner_name TEXT NOT NULL,
  phone TEXT NOT NULL,
  email TEXT NOT NULL,
  address TEXT NOT NULL DEFAULT '',
  logo_url TEXT,
  brand_color TEXT NOT NULL DEFAULT '#5145CD' CHECK (brand_color ~ '^#[0-9A-Fa-f]{6}$'),
  card_theme public.card_theme NOT NULL DEFAULT 'indigo_wave',
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  onboarding_completed BOOLEAN NOT NULL DEFAULT FALSE,
  onboarding_step INT NOT NULL DEFAULT 1 CHECK (onboarding_step BETWEEN 1 AND 5),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_businesses_owner_id ON public.businesses(owner_id);
CREATE INDEX IF NOT EXISTS idx_businesses_is_active ON public.businesses(is_active);

DROP TRIGGER IF EXISTS trg_businesses_updated_at ON public.businesses;
CREATE TRIGGER trg_businesses_updated_at
  BEFORE UPDATE ON public.businesses
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- -----------------------------------------------------------------------------
-- 3. business_members
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.business_members (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  business_id UUID NOT NULL REFERENCES public.businesses(id) ON DELETE CASCADE,
  user_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  invited_email TEXT,
  display_name TEXT NOT NULL,
  role public.member_role NOT NULL DEFAULT 'staff',
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  invited_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT uq_business_member_user UNIQUE (business_id, user_id)
);

CREATE INDEX IF NOT EXISTS idx_business_members_business ON public.business_members(business_id);
CREATE INDEX IF NOT EXISTS idx_business_members_user ON public.business_members(user_id);

DROP TRIGGER IF EXISTS trg_business_members_updated_at ON public.business_members;
CREATE TRIGGER trg_business_members_updated_at
  BEFORE UPDATE ON public.business_members
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- -----------------------------------------------------------------------------
-- 4. customers
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.customers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  business_id UUID NOT NULL REFERENCES public.businesses(id) ON DELETE CASCADE,
  customer_code TEXT NOT NULL,
  full_name TEXT NOT NULL CHECK (char_length(trim(full_name)) >= 2),
  mobile_raw TEXT NOT NULL,
  mobile_normalized TEXT NOT NULL,
  email TEXT,
  marketing_consent BOOLEAN NOT NULL DEFAULT FALSE,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT uq_customer_business_mobile UNIQUE (business_id, mobile_normalized),
  CONSTRAINT uq_customer_business_code UNIQUE (business_id, customer_code)
);

CREATE INDEX IF NOT EXISTS idx_customers_business_id ON public.customers(business_id);
CREATE INDEX IF NOT EXISTS idx_customers_mobile_norm ON public.customers(business_id, mobile_normalized);
CREATE INDEX IF NOT EXISTS idx_customers_name ON public.customers(business_id, lower(full_name));

CREATE OR REPLACE FUNCTION public.normalize_customer_mobile_trigger()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = public
AS $$
BEGIN
  NEW.mobile_normalized := public.normalize_mobile(NEW.mobile_raw);
  IF char_length(NEW.mobile_normalized) < 7 THEN
    RAISE EXCEPTION 'Invalid mobile number: must contain at least 7 digits';
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_customers_normalize_mobile ON public.customers;
CREATE TRIGGER trg_customers_normalize_mobile
  BEFORE INSERT OR UPDATE OF mobile_raw ON public.customers
  FOR EACH ROW EXECUTE FUNCTION public.normalize_customer_mobile_trigger();

DROP TRIGGER IF EXISTS trg_customers_updated_at ON public.customers;
CREATE TRIGGER trg_customers_updated_at
  BEFORE UPDATE ON public.customers
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- -----------------------------------------------------------------------------
-- 5. loyalty_programs
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.loyalty_programs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  business_id UUID NOT NULL REFERENCES public.businesses(id) ON DELETE CASCADE,
  name TEXT NOT NULL DEFAULT 'Haircut Rewards Club',
  description TEXT NOT NULL DEFAULT 'Earn 1 stamp for every completed paid haircut. Collect 5 stamps to unlock your 6th haircut FREE!',
  program_type TEXT NOT NULL DEFAULT 'stamp_card', -- extensible for future types (points, tiers, visits)
  required_stamps INT NOT NULL DEFAULT 5 CHECK (required_stamps BETWEEN 2 AND 20),
  reward_title TEXT NOT NULL DEFAULT 'Free Haircut',
  reward_description TEXT NOT NULL DEFAULT 'Your next haircut is completely FREE.',
  reward_validity_days INT CHECK (reward_validity_days IS NULL OR reward_validity_days > 0),
  card_theme public.card_theme NOT NULL DEFAULT 'indigo_wave',
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_loyalty_programs_business ON public.loyalty_programs(business_id);
-- Enforce at most one active program per business for MVP
CREATE UNIQUE INDEX IF NOT EXISTS uq_active_program_per_business
  ON public.loyalty_programs(business_id)
  WHERE is_active = TRUE;

DROP TRIGGER IF EXISTS trg_loyalty_programs_updated_at ON public.loyalty_programs;
CREATE TRIGGER trg_loyalty_programs_updated_at
  BEFORE UPDATE ON public.loyalty_programs
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- -----------------------------------------------------------------------------
-- 6. loyalty_cards
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.loyalty_cards (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  business_id UUID NOT NULL REFERENCES public.businesses(id) ON DELETE CASCADE,
  customer_id UUID NOT NULL REFERENCES public.customers(id) ON DELETE CASCADE,
  program_id UUID NOT NULL REFERENCES public.loyalty_programs(id) ON DELETE RESTRICT,
  current_stamps INT NOT NULL DEFAULT 0 CHECK (current_stamps >= 0),
  total_stamps_earned INT NOT NULL DEFAULT 0 CHECK (total_stamps_earned >= 0),
  total_visits INT NOT NULL DEFAULT 0 CHECK (total_visits >= 0),
  rewards_unlocked INT NOT NULL DEFAULT 0 CHECK (rewards_unlocked >= 0),
  rewards_redeemed INT NOT NULL DEFAULT 0 CHECK (rewards_redeemed >= 0),
  cycle_number INT NOT NULL DEFAULT 1 CHECK (cycle_number >= 1),
  status public.card_status NOT NULL DEFAULT 'active',
  last_visit_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT uq_card_customer_program UNIQUE (customer_id, program_id)
);

CREATE INDEX IF NOT EXISTS idx_loyalty_cards_business ON public.loyalty_cards(business_id);
CREATE INDEX IF NOT EXISTS idx_loyalty_cards_customer ON public.loyalty_cards(customer_id);
CREATE INDEX IF NOT EXISTS idx_loyalty_cards_status ON public.loyalty_cards(business_id, status);

DROP TRIGGER IF EXISTS trg_loyalty_cards_updated_at ON public.loyalty_cards;
CREATE TRIGGER trg_loyalty_cards_updated_at
  BEFORE UPDATE ON public.loyalty_cards
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- -----------------------------------------------------------------------------
-- 7. loyalty_transactions
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.loyalty_transactions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  business_id UUID NOT NULL REFERENCES public.businesses(id) ON DELETE CASCADE,
  customer_id UUID NOT NULL REFERENCES public.customers(id) ON DELETE CASCADE,
  card_id UUID NOT NULL REFERENCES public.loyalty_cards(id) ON DELETE CASCADE,
  program_id UUID NOT NULL REFERENCES public.loyalty_programs(id) ON DELETE RESTRICT,
  staff_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  type public.transaction_type NOT NULL,
  stamps_delta INT NOT NULL,
  previous_stamps INT NOT NULL CHECK (previous_stamps >= 0),
  new_stamps INT NOT NULL CHECK (new_stamps >= 0),
  cycle_number INT NOT NULL DEFAULT 1,
  idempotency_key TEXT NOT NULL UNIQUE,
  note TEXT,
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_transactions_business_created ON public.loyalty_transactions(business_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_transactions_customer ON public.loyalty_transactions(customer_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_transactions_staff ON public.loyalty_transactions(staff_id, created_at DESC);

-- -----------------------------------------------------------------------------
-- 8. rewards
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.rewards (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  business_id UUID NOT NULL REFERENCES public.businesses(id) ON DELETE CASCADE,
  customer_id UUID NOT NULL REFERENCES public.customers(id) ON DELETE CASCADE,
  card_id UUID NOT NULL REFERENCES public.loyalty_cards(id) ON DELETE CASCADE,
  program_id UUID NOT NULL REFERENCES public.loyalty_programs(id) ON DELETE RESTRICT,
  cycle_number INT NOT NULL,
  title TEXT NOT NULL,
  description TEXT NOT NULL,
  status public.reward_status NOT NULL DEFAULT 'unlocked',
  unlocked_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  expires_at TIMESTAMPTZ,
  redeemed_at TIMESTAMPTZ,
  redeemed_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT uq_reward_card_cycle UNIQUE (card_id, cycle_number)
);

CREATE INDEX IF NOT EXISTS idx_rewards_business_status ON public.rewards(business_id, status);
CREATE INDEX IF NOT EXISTS idx_rewards_customer ON public.rewards(customer_id);

DROP TRIGGER IF EXISTS trg_rewards_updated_at ON public.rewards;
CREATE TRIGGER trg_rewards_updated_at
  BEFORE UPDATE ON public.rewards
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- -----------------------------------------------------------------------------
-- 9. reward_redemptions
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.reward_redemptions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  business_id UUID NOT NULL REFERENCES public.businesses(id) ON DELETE CASCADE,
  reward_id UUID NOT NULL UNIQUE REFERENCES public.rewards(id) ON DELETE RESTRICT,
  customer_id UUID NOT NULL REFERENCES public.customers(id) ON DELETE CASCADE,
  card_id UUID NOT NULL REFERENCES public.loyalty_cards(id) ON DELETE CASCADE,
  staff_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  transaction_id UUID NOT NULL UNIQUE REFERENCES public.loyalty_transactions(id) ON DELETE RESTRICT,
  idempotency_key TEXT NOT NULL UNIQUE,
  notes TEXT,
  redeemed_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_redemptions_business ON public.reward_redemptions(business_id, redeemed_at DESC);

-- -----------------------------------------------------------------------------
-- 10. qr_tokens
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.qr_tokens (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  business_id UUID NOT NULL REFERENCES public.businesses(id) ON DELETE CASCADE,
  customer_id UUID REFERENCES public.customers(id) ON DELETE CASCADE,
  token_type public.qr_token_type NOT NULL,
  public_token TEXT NOT NULL UNIQUE DEFAULT public.generate_opaque_token(24),
  token_hash TEXT NOT NULL UNIQUE,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  expires_at TIMESTAMPTZ,
  scan_count INT NOT NULL DEFAULT 0,
  last_scanned_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT chk_qr_token_owner CHECK (
    (token_type = 'business_registration' AND customer_id IS NULL) OR
    (token_type = 'customer_card' AND customer_id IS NOT NULL)
  )
);

CREATE INDEX IF NOT EXISTS idx_qr_tokens_business_type ON public.qr_tokens(business_id, token_type);
CREATE INDEX IF NOT EXISTS idx_qr_tokens_customer ON public.qr_tokens(customer_id);

CREATE OR REPLACE FUNCTION public.hash_qr_token_trigger()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = public, extensions
AS $$
BEGIN
  IF NEW.public_token IS NULL OR char_length(NEW.public_token) < 16 THEN
    NEW.public_token := public.generate_opaque_token(24);
  END IF;
  NEW.token_hash := encode(extensions.digest(NEW.public_token, 'sha256'), 'hex');
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_qr_tokens_hash ON public.qr_tokens;
CREATE TRIGGER trg_qr_tokens_hash
  BEFORE INSERT OR UPDATE OF public_token ON public.qr_tokens
  FOR EACH ROW EXECUTE FUNCTION public.hash_qr_token_trigger();

DROP TRIGGER IF EXISTS trg_qr_tokens_updated_at ON public.qr_tokens;
CREATE TRIGGER trg_qr_tokens_updated_at
  BEFORE UPDATE ON public.qr_tokens
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- -----------------------------------------------------------------------------
-- 11. audit_logs (append-only)
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.audit_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  business_id UUID REFERENCES public.businesses(id) ON DELETE SET NULL,
  actor_user_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  actor_role TEXT NOT NULL,
  customer_id UUID REFERENCES public.customers(id) ON DELETE SET NULL,
  entity_type TEXT NOT NULL,
  entity_id UUID,
  action TEXT NOT NULL,
  transaction_type TEXT,
  previous_balance INT,
  new_balance INT,
  details JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_audit_logs_business_created ON public.audit_logs(business_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_audit_logs_customer ON public.audit_logs(customer_id, created_at DESC);
