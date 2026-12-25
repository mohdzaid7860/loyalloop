-- =============================================================================
-- LoyalLoop Migration 00003: Atomic Server-Side Loyalty RPC Functions
-- =============================================================================
-- All critical state transitions (stamp issuance, reward unlocking, reward
-- redemption, customer registration, opaque card lookup, onboarding creation)
-- run inside transactional SECURITY DEFINER functions with row locking.

-- -----------------------------------------------------------------------------
-- 1. Create business + owner membership + default program + business QR
-- -----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.complete_business_onboarding(
  p_name TEXT,
  p_category TEXT,
  p_owner_name TEXT,
  p_phone TEXT,
  p_email TEXT,
  p_address TEXT,
  p_logo_url TEXT DEFAULT NULL,
  p_brand_color TEXT DEFAULT '#5145CD',
  p_card_theme public.card_theme DEFAULT 'indigo_wave',
  p_program_name TEXT DEFAULT 'Haircut Rewards Club',
  p_required_stamps INT DEFAULT 5,
  p_reward_title TEXT DEFAULT 'Free Haircut',
  p_reward_description TEXT DEFAULT 'Congratulations! Your next haircut is FREE.',
  p_reward_validity_days INT DEFAULT NULL
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, extensions
AS $$
DECLARE
  v_user_id UUID := auth.uid();
  v_slug TEXT;
  v_business_id UUID;
  v_program_id UUID;
  v_qr_token TEXT;
BEGIN
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'Authentication required';
  END IF;

  IF p_required_stamps < 2 OR p_required_stamps > 20 THEN
    RAISE EXCEPTION 'Required stamps must be between 2 and 20';
  END IF;

  -- Generate unique URL-friendly slug
  v_slug := lower(regexp_replace(trim(p_name), '[^a-zA-Z0-9]+', '-', 'g'));
  v_slug := trim(both '-' from v_slug) || '-' || substr(replace(gen_random_uuid()::text, '-', ''), 1, 6);

  INSERT INTO public.businesses (
    owner_id, name, slug, category, owner_name, phone, email, address,
    logo_url, brand_color, card_theme, onboarding_completed, onboarding_step
  )
  VALUES (
    v_user_id, trim(p_name), v_slug, trim(p_category), trim(p_owner_name),
    trim(p_phone), trim(p_email), trim(COALESCE(p_address, '')),
    p_logo_url, p_brand_color, p_card_theme, TRUE, 5
  )
  RETURNING id INTO v_business_id;

  INSERT INTO public.business_members (business_id, user_id, invited_email, display_name, role, is_active, invited_by)
  VALUES (v_business_id, v_user_id, trim(p_email), trim(p_owner_name), 'owner', TRUE, v_user_id)
  ON CONFLICT (business_id, user_id) DO NOTHING;

  INSERT INTO public.loyalty_programs (
    business_id, name, description, required_stamps, reward_title,
    reward_description, reward_validity_days, card_theme, is_active, created_by
  )
  VALUES (
    v_business_id, trim(p_program_name),
    'Collect ' || p_required_stamps || ' stamps from paid haircuts to unlock your ' || lower(trim(p_reward_title)) || '.',
    p_required_stamps, trim(p_reward_title), trim(p_reward_description),
    p_reward_validity_days, p_card_theme, TRUE, v_user_id
  )
  RETURNING id INTO v_program_id;

  INSERT INTO public.qr_tokens (business_id, customer_id, token_type, token_hash)
  VALUES (v_business_id, NULL, 'business_registration', 'pending')
  RETURNING public_token INTO v_qr_token;

  INSERT INTO public.audit_logs (business_id, actor_user_id, actor_role, entity_type, entity_id, action, details)
  VALUES (
    v_business_id, v_user_id, 'business_owner', 'business', v_business_id,
    'business_created', jsonb_build_object('name', trim(p_name), 'program_id', v_program_id)
  );

  RETURN jsonb_build_object(
    'business_id', v_business_id,
    'slug', v_slug,
    'program_id', v_program_id,
    'registration_qr_token', v_qr_token
  );
END;
$$;

-- -----------------------------------------------------------------------------
-- 2. Public: Get business branding info for QR registration page
-- -----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.get_registration_business_by_token(p_token TEXT)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, extensions
AS $$
DECLARE
  v_result JSONB;
BEGIN
  SELECT jsonb_build_object(
    'business_id', b.id,
    'business_name', b.name,
    'category', b.category,
    'address', b.address,
    'phone', b.phone,
    'logo_url', b.logo_url,
    'brand_color', b.brand_color,
    'card_theme', b.card_theme,
    'program_name', lp.name,
    'required_stamps', lp.required_stamps,
    'reward_title', lp.reward_title,
    'reward_description', lp.reward_description
  ) INTO v_result
  FROM public.qr_tokens qt
  JOIN public.businesses b ON b.id = qt.business_id
  LEFT JOIN public.loyalty_programs lp ON lp.business_id = b.id AND lp.is_active = TRUE
  WHERE qt.token_hash = encode(extensions.digest(p_token, 'sha256'), 'hex')
    AND qt.token_type = 'business_registration'
    AND qt.is_active = TRUE
    AND (qt.expires_at IS NULL OR qt.expires_at > NOW())
    AND b.is_active = TRUE;

  IF v_result IS NULL THEN
    RETURN NULL;
  END IF;

  RETURN v_result;
END;
$$;

-- -----------------------------------------------------------------------------
-- 3. Public (or Staff): Register customer via business QR token (deduped)
-- -----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.register_customer_by_qr(
  p_business_qr_token TEXT,
  p_full_name TEXT,
  p_mobile TEXT,
  p_email TEXT DEFAULT NULL,
  p_marketing_consent BOOLEAN DEFAULT FALSE
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, extensions
AS $$
DECLARE
  v_business_id UUID;
  v_program_id UUID;
  v_norm_mobile TEXT;
  v_existing_customer_id UUID;
  v_customer_id UUID;
  v_customer_code TEXT;
  v_card_id UUID;
  v_card_token TEXT;
  v_is_existing BOOLEAN := FALSE;
BEGIN
  IF char_length(trim(COALESCE(p_full_name, ''))) < 2 THEN
    RAISE EXCEPTION 'Full name must be at least 2 characters';
  END IF;

  v_norm_mobile := public.normalize_mobile(p_mobile);
  IF char_length(v_norm_mobile) < 7 THEN
    RAISE EXCEPTION 'Please enter a valid mobile number';
  END IF;

  SELECT qt.business_id INTO v_business_id
  FROM public.qr_tokens qt
  JOIN public.businesses b ON b.id = qt.business_id
  WHERE qt.token_hash = encode(extensions.digest(p_business_qr_token, 'sha256'), 'hex')
    AND qt.token_type = 'business_registration'
    AND qt.is_active = TRUE
    AND (qt.expires_at IS NULL OR qt.expires_at > NOW())
    AND b.is_active = TRUE;

  IF v_business_id IS NULL THEN
    RAISE EXCEPTION 'Invalid or expired business QR code';
  END IF;

  -- Increment registration QR scan count
  UPDATE public.qr_tokens
  SET scan_count = scan_count + 1, last_scanned_at = NOW()
  WHERE token_hash = encode(extensions.digest(p_business_qr_token, 'sha256'), 'hex');

  SELECT id INTO v_program_id
  FROM public.loyalty_programs
  WHERE business_id = v_business_id AND is_active = TRUE
  LIMIT 1;

  IF v_program_id IS NULL THEN
    RAISE EXCEPTION 'This business does not have an active loyalty program yet';
  END IF;

  -- Duplicate check by normalized mobile number inside same business
  SELECT id INTO v_existing_customer_id
  FROM public.customers
  WHERE business_id = v_business_id AND mobile_normalized = v_norm_mobile;

  IF v_existing_customer_id IS NOT NULL THEN
    v_is_existing := TRUE;
    v_customer_id := v_existing_customer_id;

    SELECT public_token INTO v_card_token
    FROM public.qr_tokens
    WHERE customer_id = v_customer_id AND token_type = 'customer_card' AND is_active = TRUE
    LIMIT 1;

    SELECT customer_code INTO v_customer_code FROM public.customers WHERE id = v_customer_id;

    IF v_card_token IS NULL THEN
      INSERT INTO public.qr_tokens (business_id, customer_id, token_type, token_hash)
      VALUES (v_business_id, v_customer_id, 'customer_card', 'pending')
      RETURNING public_token INTO v_card_token;
    END IF;
  ELSE
    v_customer_code := 'LL-' || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 6));

    INSERT INTO public.customers (
      business_id, customer_code, full_name, mobile_raw, mobile_normalized, email, marketing_consent
    )
    VALUES (
      v_business_id, v_customer_code, trim(p_full_name), trim(p_mobile),
      v_norm_mobile, NULLIF(trim(COALESCE(p_email, '')), ''), COALESCE(p_marketing_consent, FALSE)
    )
    RETURNING id INTO v_customer_id;

    INSERT INTO public.loyalty_cards (business_id, customer_id, program_id)
    VALUES (v_business_id, v_customer_id, v_program_id)
    RETURNING id INTO v_card_id;

    INSERT INTO public.qr_tokens (business_id, customer_id, token_type, token_hash)
    VALUES (v_business_id, v_customer_id, 'customer_card', 'pending')
    RETURNING public_token INTO v_card_token;

    INSERT INTO public.audit_logs (business_id, actor_role, customer_id, entity_type, entity_id, action, details)
    VALUES (
      v_business_id, 'customer_self_signup', v_customer_id, 'customer', v_customer_id,
      'customer_registered', jsonb_build_object('source', 'business_qr')
    );
  END IF;

  RETURN jsonb_build_object(
    'customer_id', v_customer_id,
    'customer_code', v_customer_code,
    'card_token', v_card_token,
    'already_registered', v_is_existing
  );
END;
$$;

-- -----------------------------------------------------------------------------
-- 4. Staff/Owner: Register customer directly from dashboard
-- -----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.register_customer_by_staff(
  p_business_id UUID,
  p_full_name TEXT,
  p_mobile TEXT,
  p_email TEXT DEFAULT NULL,
  p_marketing_consent BOOLEAN DEFAULT FALSE
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, extensions
AS $$
DECLARE
  v_user_id UUID := auth.uid();
  v_norm_mobile TEXT;
  v_program_id UUID;
  v_customer_id UUID;
  v_customer_code TEXT;
  v_card_id UUID;
  v_card_token TEXT;
BEGIN
  IF v_user_id IS NULL OR NOT public.is_business_member(p_business_id) THEN
    RAISE EXCEPTION 'Unauthorized: you do not have access to this business';
  END IF;

  v_norm_mobile := public.normalize_mobile(p_mobile);
  IF char_length(v_norm_mobile) < 7 THEN
    RAISE EXCEPTION 'Invalid mobile number';
  END IF;

  IF EXISTS (
    SELECT 1 FROM public.customers
    WHERE business_id = p_business_id AND mobile_normalized = v_norm_mobile
  ) THEN
    RAISE EXCEPTION 'A customer with this mobile number is already registered in your business';
  END IF;

  SELECT id INTO v_program_id
  FROM public.loyalty_programs
  WHERE business_id = p_business_id AND is_active = TRUE
  LIMIT 1;

  IF v_program_id IS NULL THEN
    RAISE EXCEPTION 'Please create an active loyalty program before registering customers';
  END IF;

  v_customer_code := 'LL-' || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 6));

  INSERT INTO public.customers (
    business_id, customer_code, full_name, mobile_raw, mobile_normalized, email, marketing_consent
  )
  VALUES (
    p_business_id, v_customer_code, trim(p_full_name), trim(p_mobile),
    v_norm_mobile, NULLIF(trim(COALESCE(p_email, '')), ''), COALESCE(p_marketing_consent, FALSE)
  )
  RETURNING id INTO v_customer_id;

  INSERT INTO public.loyalty_cards (business_id, customer_id, program_id)
  VALUES (p_business_id, v_customer_id, v_program_id)
  RETURNING id INTO v_card_id;

  INSERT INTO public.qr_tokens (business_id, customer_id, token_type, token_hash)
  VALUES (p_business_id, v_customer_id, 'customer_card', 'pending')
  RETURNING public_token INTO v_card_token;

  INSERT INTO public.audit_logs (business_id, actor_user_id, actor_role, customer_id, entity_type, entity_id, action, details)
  VALUES (
    p_business_id, v_user_id, 'staff', v_customer_id, 'customer', v_customer_id,
    'customer_registered', jsonb_build_object('source', 'dashboard')
  );

  RETURN jsonb_build_object(
    'customer_id', v_customer_id,
    'customer_code', v_customer_code,
    'card_id', v_card_id,
    'card_token', v_card_token
  );
END;
$$;

-- -----------------------------------------------------------------------------
-- 5. Public: Read-only customer digital loyalty card by opaque token
-- -----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.get_customer_card_by_token(p_card_token TEXT)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, extensions
AS $$
DECLARE
  v_customer_id UUID;
  v_business_id UUID;
  v_result JSONB;
  v_history JSONB;
BEGIN
  SELECT qt.customer_id, qt.business_id
  INTO v_customer_id, v_business_id
  FROM public.qr_tokens qt
  WHERE qt.token_hash = encode(extensions.digest(p_card_token, 'sha256'), 'hex')
    AND qt.token_type = 'customer_card'
    AND qt.is_active = TRUE
    AND (qt.expires_at IS NULL OR qt.expires_at > NOW());

  IF v_customer_id IS NULL THEN
    RETURN NULL;
  END IF;

  SELECT COALESCE(jsonb_agg(tx_row ORDER BY tx_row.created_at DESC), '[]'::jsonb)
  INTO v_history
  FROM (
    SELECT t.id, t.type, t.stamps_delta, t.previous_stamps, t.new_stamps, t.cycle_number, t.note, t.created_at
    FROM public.loyalty_transactions t
    WHERE t.customer_id = v_customer_id
    ORDER BY t.created_at DESC
    LIMIT 20
  ) tx_row;

  SELECT jsonb_build_object(
    'customer_id', c.id,
    'customer_code', c.customer_code,
    'customer_name', c.full_name,
    'card_token', p_card_token,
    'business', jsonb_build_object(
      'id', b.id,
      'name', b.name,
      'category', b.category,
      'address', b.address,
      'phone', b.phone,
      'logo_url', b.logo_url,
      'brand_color', b.brand_color,
      'card_theme', b.card_theme
    ),
    'program', jsonb_build_object(
      'id', lp.id,
      'name', lp.name,
      'required_stamps', lp.required_stamps,
      'reward_title', lp.reward_title,
      'reward_description', lp.reward_description,
      'card_theme', lp.card_theme
    ),
    'card', jsonb_build_object(
      'id', lc.id,
      'current_stamps', lc.current_stamps,
      'total_stamps_earned', lc.total_stamps_earned,
      'total_visits', lc.total_visits,
      'rewards_unlocked', lc.rewards_unlocked,
      'rewards_redeemed', lc.rewards_redeemed,
      'cycle_number', lc.cycle_number,
      'status', lc.status,
      'last_visit_at', lc.last_visit_at
    ),
    'active_reward', (
      SELECT jsonb_build_object(
        'id', r.id,
        'title', r.title,
        'description', r.description,
        'status', r.status,
        'unlocked_at', r.unlocked_at,
        'expires_at', r.expires_at
      )
      FROM public.rewards r
      WHERE r.customer_id = c.id AND r.status = 'unlocked'
      ORDER BY r.unlocked_at DESC
      LIMIT 1
    ),
    'transactions', v_history
  ) INTO v_result
  FROM public.customers c
  JOIN public.businesses b ON b.id = c.business_id
  JOIN public.loyalty_cards lc ON lc.customer_id = c.id
  JOIN public.loyalty_programs lp ON lp.id = lc.program_id
  WHERE c.id = v_customer_id AND c.is_active = TRUE;

  RETURN v_result;
END;
$$;

-- -----------------------------------------------------------------------------
-- 6. Staff Scanner Lookup by customer QR token (strictly tenant-isolated!)
-- -----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.lookup_customer_for_staff(p_card_token TEXT)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, extensions
AS $$
DECLARE
  v_user_id UUID := auth.uid();
  v_business_id UUID;
  v_result JSONB;
BEGIN
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'Authentication required';
  END IF;

  SELECT qt.business_id INTO v_business_id
  FROM public.qr_tokens qt
  WHERE qt.token_hash = encode(extensions.digest(p_card_token, 'sha256'), 'hex')
    AND qt.token_type = 'customer_card'
    AND qt.is_active = TRUE;

  IF v_business_id IS NULL THEN
    RAISE EXCEPTION 'Invalid or inactive customer QR code';
  END IF;

  IF NOT public.is_business_member(v_business_id) AND NOT public.is_super_admin() THEN
    RAISE EXCEPTION 'Unauthorized: this customer belongs to another business';
  END IF;

  UPDATE public.qr_tokens
  SET scan_count = scan_count + 1, last_scanned_at = NOW()
  WHERE token_hash = encode(extensions.digest(p_card_token, 'sha256'), 'hex');

  SELECT public.get_customer_card_by_token(p_card_token) INTO v_result;
  RETURN v_result;
END;
$$;

-- -----------------------------------------------------------------------------
-- 7. CRITICAL: Atomic Stamp Issuance (prevents duplicates & race conditions)
-- -----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.issue_stamp_atomic(
  p_customer_id UUID,
  p_idempotency_key TEXT,
  p_note TEXT DEFAULT 'Completed paid haircut'
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, extensions
AS $$
DECLARE
  v_user_id UUID := auth.uid();
  v_actor_role TEXT;
  v_card public.loyalty_cards%ROWTYPE;
  v_program public.loyalty_programs%ROWTYPE;
  v_existing_tx public.loyalty_transactions%ROWTYPE;
  v_prev_stamps INT;
  v_new_stamps INT;
  v_reward_unlocked BOOLEAN := FALSE;
  v_reward_id UUID;
  v_tx_id UUID;
  v_expires_at TIMESTAMPTZ;
BEGIN
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'Authentication required';
  END IF;

  IF char_length(trim(COALESCE(p_idempotency_key, ''))) < 8 THEN
    RAISE EXCEPTION 'A valid idempotency key is required';
  END IF;

  -- Idempotency check: return existing transaction if retried
  SELECT * INTO v_existing_tx
  FROM public.loyalty_transactions
  WHERE idempotency_key = p_idempotency_key;

  IF FOUND THEN
    RETURN jsonb_build_object(
      'duplicate', TRUE,
      'transaction_id', v_existing_tx.id,
      'previous_stamps', v_existing_tx.previous_stamps,
      'new_stamps', v_existing_tx.new_stamps,
      'message', 'Duplicate request ignored — stamp was already recorded.'
    );
  END IF;

  -- Lock the customer's active loyalty card row to prevent concurrent races
  SELECT lc.* INTO v_card
  FROM public.loyalty_cards lc
  JOIN public.loyalty_programs lp ON lp.id = lc.program_id
  WHERE lc.customer_id = p_customer_id AND lp.is_active = TRUE
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Active loyalty card not found for this customer';
  END IF;

  -- Strict server-side authorization check
  IF NOT public.is_business_member(v_card.business_id) THEN
    RAISE EXCEPTION 'Unauthorized: only active staff of this business can issue stamps';
  END IF;

  SELECT COALESCE(role::text, 'staff') INTO v_actor_role
  FROM public.profiles WHERE id = v_user_id;

  SELECT * INTO v_program FROM public.loyalty_programs WHERE id = v_card.program_id;

  -- Prevent issuing stamps if customer already has an unlocked reward waiting
  IF v_card.status = 'reward_unlocked' OR v_card.current_stamps >= v_program.required_stamps THEN
    RAISE EXCEPTION 'Reward already unlocked! Please redeem the free reward before starting the next stamp cycle.';
  END IF;

  -- Prevent accidental double-stamp within 60 seconds by checking recent stamp
  IF EXISTS (
    SELECT 1 FROM public.loyalty_transactions
    WHERE card_id = v_card.id
      AND type = 'stamp_issued'
      AND created_at > NOW() - INTERVAL '60 seconds'
  ) THEN
    RAISE EXCEPTION 'A stamp was just issued to this customer less than 60 seconds ago.';
  END IF;

  v_prev_stamps := v_card.current_stamps;
  v_new_stamps := v_prev_stamps + 1;

  IF v_new_stamps >= v_program.required_stamps THEN
    v_reward_unlocked := TRUE;
    v_new_stamps := v_program.required_stamps;
    IF v_program.reward_validity_days IS NOT NULL THEN
      v_expires_at := NOW() + make_interval(days => v_program.reward_validity_days);
    END IF;
  END IF;

  -- Record immutable stamp transaction
  INSERT INTO public.loyalty_transactions (
    business_id, customer_id, card_id, program_id, staff_id,
    type, stamps_delta, previous_stamps, new_stamps, cycle_number,
    idempotency_key, note
  )
  VALUES (
    v_card.business_id, v_card.customer_id, v_card.id, v_card.program_id, v_user_id,
    'stamp_issued', 1, v_prev_stamps, v_new_stamps, v_card.cycle_number,
    p_idempotency_key, COALESCE(NULLIF(trim(p_note), ''), 'Completed paid haircut')
  )
  RETURNING id INTO v_tx_id;

  -- If reward unlocked, create reward record + unlock transaction
  IF v_reward_unlocked THEN
    INSERT INTO public.rewards (
      business_id, customer_id, card_id, program_id, cycle_number,
      title, description, status, expires_at
    )
    VALUES (
      v_card.business_id, v_card.customer_id, v_card.id, v_card.program_id,
      v_card.cycle_number, v_program.reward_title, v_program.reward_description,
      'unlocked', v_expires_at
    )
    RETURNING id INTO v_reward_id;

    INSERT INTO public.loyalty_transactions (
      business_id, customer_id, card_id, program_id, staff_id,
      type, stamps_delta, previous_stamps, new_stamps, cycle_number,
      idempotency_key, note, metadata
    )
    VALUES (
      v_card.business_id, v_card.customer_id, v_card.id, v_card.program_id, v_user_id,
      'reward_unlocked', 0, v_new_stamps, v_new_stamps, v_card.cycle_number,
      p_idempotency_key || ':unlock', 'Reward unlocked: ' || v_program.reward_title,
      jsonb_build_object('reward_id', v_reward_id)
    );
  END IF;

  -- Update card balance
  UPDATE public.loyalty_cards
  SET
    current_stamps = v_new_stamps,
    total_stamps_earned = total_stamps_earned + 1,
    total_visits = total_visits + 1,
    rewards_unlocked = rewards_unlocked + CASE WHEN v_reward_unlocked THEN 1 ELSE 0 END,
    status = CASE WHEN v_reward_unlocked THEN 'reward_unlocked'::public.card_status ELSE 'active'::public.card_status END,
    last_visit_at = NOW()
  WHERE id = v_card.id;

  -- Write audit log
  INSERT INTO public.audit_logs (
    business_id, actor_user_id, actor_role, customer_id, entity_type, entity_id,
    action, transaction_type, previous_balance, new_balance, details
  )
  VALUES (
    v_card.business_id, v_user_id, v_actor_role, v_card.customer_id, 'loyalty_card', v_card.id,
    CASE WHEN v_reward_unlocked THEN 'stamp_issued_reward_unlocked' ELSE 'stamp_issued' END,
    'stamp_issued', v_prev_stamps, v_new_stamps,
    jsonb_build_object('transaction_id', v_tx_id, 'reward_id', v_reward_id, 'cycle', v_card.cycle_number)
  );

  RETURN jsonb_build_object(
    'duplicate', FALSE,
    'transaction_id', v_tx_id,
    'previous_stamps', v_prev_stamps,
    'new_stamps', v_new_stamps,
    'required_stamps', v_program.required_stamps,
    'reward_unlocked', v_reward_unlocked,
    'reward_id', v_reward_id,
    'cycle_number', v_card.cycle_number,
    'message', CASE
      WHEN v_reward_unlocked THEN 'Stamp added! Congratulations — reward unlocked!'
      ELSE 'Stamp added (' || v_new_stamps || '/' || v_program.required_stamps || ').'
    END
  );
END;
$$;

-- -----------------------------------------------------------------------------
-- 8. CRITICAL: Atomic Reward Redemption (resets cycle, awards 0 stamps)
-- -----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.redeem_reward_atomic(
  p_reward_id UUID,
  p_idempotency_key TEXT,
  p_notes TEXT DEFAULT 'Redeemed free haircut'
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, extensions
AS $$
DECLARE
  v_user_id UUID := auth.uid();
  v_actor_role TEXT;
  v_reward public.rewards%ROWTYPE;
  v_card public.loyalty_cards%ROWTYPE;
  v_existing_tx public.loyalty_transactions%ROWTYPE;
  v_prev_stamps INT;
  v_tx_id UUID;
BEGIN
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'Authentication required';
  END IF;

  IF char_length(trim(COALESCE(p_idempotency_key, ''))) < 8 THEN
    RAISE EXCEPTION 'A valid idempotency key is required';
  END IF;

  SELECT * INTO v_existing_tx
  FROM public.loyalty_transactions
  WHERE idempotency_key = p_idempotency_key;

  IF FOUND THEN
    RETURN jsonb_build_object(
      'duplicate', TRUE,
      'transaction_id', v_existing_tx.id,
      'message', 'Reward redemption was already processed.'
    );
  END IF;

  SELECT * INTO v_reward
  FROM public.rewards
  WHERE id = p_reward_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Reward not found';
  END IF;

  IF NOT public.is_business_member(v_reward.business_id) THEN
    RAISE EXCEPTION 'Unauthorized: only active staff of this business can redeem rewards';
  END IF;

  IF v_reward.status <> 'unlocked' THEN
    RAISE EXCEPTION 'This reward has already been % and cannot be redeemed again', v_reward.status;
  END IF;

  IF v_reward.expires_at IS NOT NULL AND v_reward.expires_at < NOW() THEN
    UPDATE public.rewards SET status = 'expired' WHERE id = v_reward.id;
    RAISE EXCEPTION 'This reward has expired';
  END IF;

  SELECT * INTO v_card
  FROM public.loyalty_cards
  WHERE id = v_reward.card_id
  FOR UPDATE;

  SELECT COALESCE(role::text, 'staff') INTO v_actor_role
  FROM public.profiles WHERE id = v_user_id;

  v_prev_stamps := v_card.current_stamps;

  -- Mark reward redeemed
  UPDATE public.rewards
  SET status = 'redeemed', redeemed_at = NOW(), redeemed_by = v_user_id
  WHERE id = v_reward.id;

  -- Immutable redemption transaction (does NOT issue a stamp)
  INSERT INTO public.loyalty_transactions (
    business_id, customer_id, card_id, program_id, staff_id,
    type, stamps_delta, previous_stamps, new_stamps, cycle_number,
    idempotency_key, note, metadata
  )
  VALUES (
    v_card.business_id, v_card.customer_id, v_card.id, v_card.program_id, v_user_id,
    'reward_redeemed', -v_prev_stamps, v_prev_stamps, 0, v_card.cycle_number,
    p_idempotency_key, COALESCE(NULLIF(trim(p_notes), ''), 'Free reward redeemed'),
    jsonb_build_object('reward_id', v_reward.id)
  )
  RETURNING id INTO v_tx_id;

  INSERT INTO public.reward_redemptions (
    business_id, reward_id, customer_id, card_id, staff_id,
    transaction_id, idempotency_key, notes
  )
  VALUES (
    v_card.business_id, v_reward.id, v_card.customer_id, v_card.id, v_user_id,
    v_tx_id, p_idempotency_key, p_notes
  );

  -- Reset current cycle stamps to 0 and advance cycle_number
  UPDATE public.loyalty_cards
  SET
    current_stamps = 0,
    rewards_redeemed = rewards_redeemed + 1,
    total_visits = total_visits + 1,
    cycle_number = cycle_number + 1,
    status = 'active',
    last_visit_at = NOW()
  WHERE id = v_card.id;

  INSERT INTO public.audit_logs (
    business_id, actor_user_id, actor_role, customer_id, entity_type, entity_id,
    action, transaction_type, previous_balance, new_balance, details
  )
  VALUES (
    v_card.business_id, v_user_id, v_actor_role, v_card.customer_id, 'reward', v_reward.id,
    'reward_redeemed', 'reward_redeemed', v_prev_stamps, 0,
    jsonb_build_object('transaction_id', v_tx_id, 'next_cycle', v_card.cycle_number + 1)
  );

  RETURN jsonb_build_object(
    'duplicate', FALSE,
    'transaction_id', v_tx_id,
    'reward_id', v_reward.id,
    'previous_stamps', v_prev_stamps,
    'new_stamps', 0,
    'next_cycle', v_card.cycle_number + 1,
    'message', 'Free reward redeemed! New loyalty cycle started at 0 stamps.'
  );
END;
$$;

-- -----------------------------------------------------------------------------
-- 9. Super Admin Platform Overview RPC
-- -----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.get_platform_stats()
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, extensions
AS $$
BEGIN
  IF NOT public.is_super_admin() THEN
    RAISE EXCEPTION 'Forbidden: super admin access required';
  END IF;

  RETURN jsonb_build_object(
    'total_businesses', (SELECT count(*) FROM public.businesses),
    'active_businesses', (SELECT count(*) FROM public.businesses WHERE is_active = TRUE),
    'total_customers', (SELECT count(*) FROM public.customers),
    'total_staff', (SELECT count(*) FROM public.business_members WHERE is_active = TRUE),
    'total_transactions', (SELECT count(*) FROM public.loyalty_transactions),
    'total_rewards_redeemed', (SELECT count(*) FROM public.rewards WHERE status = 'redeemed')
  );
END;
$$;

-- Explicit RPC grants & revokes (lock down SECURITY DEFINER functions from PUBLIC/anon)
REVOKE EXECUTE ON FUNCTION public.complete_business_onboarding(TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, public.card_theme, TEXT, INT, TEXT, TEXT, INT) FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.register_customer_by_staff(UUID, TEXT, TEXT, TEXT, BOOLEAN) FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.lookup_customer_for_staff(TEXT) FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.issue_stamp_atomic(UUID, TEXT, TEXT) FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.redeem_reward_atomic(UUID, TEXT, TEXT) FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.get_platform_stats() FROM PUBLIC, anon;

GRANT EXECUTE ON FUNCTION public.get_registration_business_by_token(TEXT) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.register_customer_by_qr(TEXT, TEXT, TEXT, TEXT, BOOLEAN) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.get_customer_card_by_token(TEXT) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.complete_business_onboarding(TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, public.card_theme, TEXT, INT, TEXT, TEXT, INT) TO authenticated;
GRANT EXECUTE ON FUNCTION public.register_customer_by_staff(UUID, TEXT, TEXT, TEXT, BOOLEAN) TO authenticated;
GRANT EXECUTE ON FUNCTION public.lookup_customer_for_staff(TEXT) TO authenticated;
GRANT EXECUTE ON FUNCTION public.issue_stamp_atomic(UUID, TEXT, TEXT) TO authenticated;
GRANT EXECUTE ON FUNCTION public.redeem_reward_atomic(UUID, TEXT, TEXT) TO authenticated;
GRANT EXECUTE ON FUNCTION public.get_platform_stats() TO authenticated;
