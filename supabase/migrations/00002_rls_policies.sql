-- =============================================================================
-- LoyalLoop Migration 00002: Row Level Security (RLS) Policies
-- =============================================================================
-- Helper security-definer functions avoid recursive RLS lookups and ensure
-- tenant isolation is strictly enforced at the PostgreSQL layer.

CREATE OR REPLACE FUNCTION public.is_super_admin()
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.profiles
    WHERE id = auth.uid()
      AND role = 'super_admin'
      AND is_active = TRUE
  );
$$;

CREATE OR REPLACE FUNCTION public.is_business_owner(target_business_id UUID)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.businesses b
    WHERE b.id = target_business_id
      AND b.owner_id = auth.uid()
  )
  OR EXISTS (
    SELECT 1 FROM public.business_members bm
    WHERE bm.business_id = target_business_id
      AND bm.user_id = auth.uid()
      AND bm.role = 'owner'
      AND bm.is_active = TRUE
  );
$$;

CREATE OR REPLACE FUNCTION public.is_business_member(target_business_id UUID)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.businesses b
    WHERE b.id = target_business_id
      AND b.owner_id = auth.uid()
      AND b.is_active = TRUE
  )
  OR EXISTS (
    SELECT 1 FROM public.business_members bm
    JOIN public.businesses b ON b.id = bm.business_id
    WHERE bm.business_id = target_business_id
      AND bm.user_id = auth.uid()
      AND bm.is_active = TRUE
      AND b.is_active = TRUE
  );
$$;

-- Enable RLS on ALL 11 tables
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.businesses ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.business_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.customers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.loyalty_programs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.loyalty_cards ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.loyalty_transactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.rewards ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.reward_redemptions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.qr_tokens ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.audit_logs ENABLE ROW LEVEL SECURITY;

-- -----------------------------------------------------------------------------
-- profiles
-- -----------------------------------------------------------------------------
DROP POLICY IF EXISTS "profiles_select_own_or_admin" ON public.profiles;
CREATE POLICY "profiles_select_own_or_admin" ON public.profiles
  FOR SELECT USING (
    id = auth.uid()
    OR public.is_super_admin()
    OR EXISTS (
      SELECT 1 FROM public.business_members bm1
      JOIN public.business_members bm2 ON bm1.business_id = bm2.business_id
      WHERE bm1.user_id = auth.uid()
        AND bm2.user_id = profiles.id
        AND bm1.is_active = TRUE
    )
  );

DROP POLICY IF EXISTS "profiles_update_own_or_admin" ON public.profiles;
CREATE POLICY "profiles_update_own_or_admin" ON public.profiles
  FOR UPDATE USING (id = auth.uid() OR public.is_super_admin())
  WITH CHECK (id = auth.uid() OR public.is_super_admin());

-- -----------------------------------------------------------------------------
-- businesses
-- -----------------------------------------------------------------------------
DROP POLICY IF EXISTS "businesses_select_member_or_admin" ON public.businesses;
CREATE POLICY "businesses_select_member_or_admin" ON public.businesses
  FOR SELECT USING (
    owner_id = auth.uid()
    OR public.is_business_member(id)
    OR public.is_super_admin()
  );

DROP POLICY IF EXISTS "businesses_insert_owner" ON public.businesses;
CREATE POLICY "businesses_insert_owner" ON public.businesses
  FOR INSERT WITH CHECK (
    owner_id = auth.uid()
  );

DROP POLICY IF EXISTS "businesses_update_owner_or_admin" ON public.businesses;
CREATE POLICY "businesses_update_owner_or_admin" ON public.businesses
  FOR UPDATE USING (
    public.is_business_owner(id) OR public.is_super_admin()
  )
  WITH CHECK (
    public.is_business_owner(id) OR public.is_super_admin()
  );

-- -----------------------------------------------------------------------------
-- business_members
-- -----------------------------------------------------------------------------
DROP POLICY IF EXISTS "members_select_same_business" ON public.business_members;
CREATE POLICY "members_select_same_business" ON public.business_members
  FOR SELECT USING (
    user_id = auth.uid()
    OR public.is_business_owner(business_id)
    OR public.is_super_admin()
  );

DROP POLICY IF EXISTS "members_insert_owner" ON public.business_members;
CREATE POLICY "members_insert_owner" ON public.business_members
  FOR INSERT WITH CHECK (
    public.is_business_owner(business_id) OR public.is_super_admin()
  );

DROP POLICY IF EXISTS "members_update_owner" ON public.business_members;
CREATE POLICY "members_update_owner" ON public.business_members
  FOR UPDATE USING (
    public.is_business_owner(business_id) OR public.is_super_admin()
  )
  WITH CHECK (
    public.is_business_owner(business_id) OR public.is_super_admin()
  );

DROP POLICY IF EXISTS "members_delete_owner" ON public.business_members;
CREATE POLICY "members_delete_owner" ON public.business_members
  FOR DELETE USING (
    public.is_business_owner(business_id) OR public.is_super_admin()
  );

-- -----------------------------------------------------------------------------
-- customers (no direct anonymous read/write; public registration uses RPC)
-- -----------------------------------------------------------------------------
DROP POLICY IF EXISTS "customers_select_member_or_admin" ON public.customers;
CREATE POLICY "customers_select_member_or_admin" ON public.customers
  FOR SELECT USING (
    public.is_business_member(business_id) OR public.is_super_admin()
  );

DROP POLICY IF EXISTS "customers_insert_member" ON public.customers;
CREATE POLICY "customers_insert_member" ON public.customers
  FOR INSERT WITH CHECK (
    public.is_business_member(business_id)
  );

DROP POLICY IF EXISTS "customers_update_owner_or_member" ON public.customers;
CREATE POLICY "customers_update_owner_or_member" ON public.customers
  FOR UPDATE USING (
    public.is_business_member(business_id) OR public.is_super_admin()
  )
  WITH CHECK (
    public.is_business_member(business_id) OR public.is_super_admin()
  );

-- -----------------------------------------------------------------------------
-- loyalty_programs
-- -----------------------------------------------------------------------------
DROP POLICY IF EXISTS "programs_select_member_or_admin" ON public.loyalty_programs;
CREATE POLICY "programs_select_member_or_admin" ON public.loyalty_programs
  FOR SELECT USING (
    public.is_business_member(business_id) OR public.is_super_admin()
  );

DROP POLICY IF EXISTS "programs_manage_owner" ON public.loyalty_programs;
CREATE POLICY "programs_manage_owner" ON public.loyalty_programs
  FOR ALL USING (
    public.is_business_owner(business_id) OR public.is_super_admin()
  )
  WITH CHECK (
    public.is_business_owner(business_id) OR public.is_super_admin()
  );

-- -----------------------------------------------------------------------------
-- loyalty_cards (READ ONLY to direct clients; writes ONLY via atomic RPC!)
-- -----------------------------------------------------------------------------
DROP POLICY IF EXISTS "cards_select_member_or_admin" ON public.loyalty_cards;
CREATE POLICY "cards_select_member_or_admin" ON public.loyalty_cards
  FOR SELECT USING (
    public.is_business_member(business_id) OR public.is_super_admin()
  );

-- -----------------------------------------------------------------------------
-- loyalty_transactions (IMMUTABLE ledger; writes ONLY via atomic RPC!)
-- -----------------------------------------------------------------------------
DROP POLICY IF EXISTS "transactions_select_member_or_admin" ON public.loyalty_transactions;
CREATE POLICY "transactions_select_member_or_admin" ON public.loyalty_transactions
  FOR SELECT USING (
    public.is_business_member(business_id) OR public.is_super_admin()
  );

-- -----------------------------------------------------------------------------
-- rewards (READ ONLY to direct clients; writes ONLY via atomic RPC!)
-- -----------------------------------------------------------------------------
DROP POLICY IF EXISTS "rewards_select_member_or_admin" ON public.rewards;
CREATE POLICY "rewards_select_member_or_admin" ON public.rewards
  FOR SELECT USING (
    public.is_business_member(business_id) OR public.is_super_admin()
  );

-- -----------------------------------------------------------------------------
-- reward_redemptions (IMMUTABLE; writes ONLY via atomic RPC!)
-- -----------------------------------------------------------------------------
DROP POLICY IF EXISTS "redemptions_select_member_or_admin" ON public.reward_redemptions;
CREATE POLICY "redemptions_select_member_or_admin" ON public.reward_redemptions
  FOR SELECT USING (
    public.is_business_member(business_id) OR public.is_super_admin()
  );

-- -----------------------------------------------------------------------------
-- qr_tokens
-- -----------------------------------------------------------------------------
DROP POLICY IF EXISTS "qr_tokens_select_member_or_admin" ON public.qr_tokens;
CREATE POLICY "qr_tokens_select_member_or_admin" ON public.qr_tokens
  FOR SELECT USING (
    public.is_business_member(business_id) OR public.is_super_admin()
  );

DROP POLICY IF EXISTS "qr_tokens_manage_owner" ON public.qr_tokens;
CREATE POLICY "qr_tokens_manage_owner" ON public.qr_tokens
  FOR ALL USING (
    public.is_business_owner(business_id) OR public.is_super_admin()
  )
  WITH CHECK (
    public.is_business_owner(business_id) OR public.is_super_admin()
  );

-- -----------------------------------------------------------------------------
-- audit_logs (APPEND-ONLY; readable by business owners & super admins)
-- -----------------------------------------------------------------------------
DROP POLICY IF EXISTS "audit_logs_select_owner_or_admin" ON public.audit_logs;
CREATE POLICY "audit_logs_select_owner_or_admin" ON public.audit_logs
  FOR SELECT USING (
    (business_id IS NOT NULL AND public.is_business_owner(business_id))
    OR public.is_super_admin()
  );
