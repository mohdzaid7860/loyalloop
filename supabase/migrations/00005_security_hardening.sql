-- =============================================================================
-- LoyalLoop Migration 00005: Security Hardening & Foreign Key Indexes
-- =============================================================================
-- Lock down internal trigger and RLS helper functions from direct public RPC exposure
REVOKE EXECUTE ON FUNCTION public.handle_new_user() FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.prevent_profile_role_escalation() FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.is_business_member(UUID) FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.is_business_owner(UUID) FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.is_super_admin() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.is_business_member(UUID) TO authenticated;
GRANT EXECUTE ON FUNCTION public.is_business_owner(UUID) TO authenticated;
GRANT EXECUTE ON FUNCTION public.is_super_admin() TO authenticated;

-- Cover remaining foreign keys for optimal query performance
CREATE INDEX IF NOT EXISTS idx_audit_logs_actor ON public.audit_logs(actor_user_id);
CREATE INDEX IF NOT EXISTS idx_business_members_invited_by ON public.business_members(invited_by);
CREATE INDEX IF NOT EXISTS idx_loyalty_cards_program ON public.loyalty_cards(program_id);
CREATE INDEX IF NOT EXISTS idx_loyalty_programs_created_by ON public.loyalty_programs(created_by);
CREATE INDEX IF NOT EXISTS idx_transactions_card ON public.loyalty_transactions(card_id);
CREATE INDEX IF NOT EXISTS idx_transactions_program ON public.loyalty_transactions(program_id);
CREATE INDEX IF NOT EXISTS idx_redemptions_card ON public.reward_redemptions(card_id);
CREATE INDEX IF NOT EXISTS idx_redemptions_customer ON public.reward_redemptions(customer_id);
CREATE INDEX IF NOT EXISTS idx_redemptions_staff ON public.reward_redemptions(staff_id);
CREATE INDEX IF NOT EXISTS idx_rewards_program ON public.rewards(program_id);
CREATE INDEX IF NOT EXISTS idx_rewards_redeemed_by ON public.rewards(redeemed_by);
