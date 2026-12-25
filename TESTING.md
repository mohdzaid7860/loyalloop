# Testing Guide — LoyalLoop

## 1. Automated Unit Tests

Critical business logic tests live in `src/app/core/utils/loyalty-logic.spec.ts` and verify:
- Mobile number normalization (`+1 (555) 123-4567`, `0044...`) and invalid length rejection
- Duplicate mobile detection inside the same business
- Opaque QR token validation and extraction from full URLs vs. raw strings
- Exact 5-stamp loyalty cycle progression (`0 → 1 → 2 → 3 → 4 → 5`, reward unlocked on #5)
- Duplicate stamp prevention via idempotency keys
- Blocking customers from self-stamping
- Cross-tenant business data isolation (staff of Business B cannot stamp Business A)
- Blocking stamping past 5 while an unlocked reward awaits redemption
- Reward redemption awarding **0 stamps**, resetting balance to `0/5`, advancing `cycle_number` to `2`
- Rejecting double-redemption and unauthorized redemption

Run them with:
```bash
# Headless single run (CI)
npm run test:ci

# Interactive Karma watcher
npm test
```

---

## 2. Database Security & Concurrency Checks (Supabase SQL Editor)

After applying migrations, verify critical invariants directly in PostgreSQL:

```sql
-- 1. Confirm RLS is enabled on all 11 tables
SELECT tablename, rowsecurity
FROM pg_tables
WHERE schemaname = 'public'
ORDER BY tablename;

-- 2. Confirm duplicate mobile prevention works per business
SELECT business_id, mobile_normalized, count(*)
FROM public.customers
GROUP BY 1, 2
HAVING count(*) > 1;
-- Expected: 0 rows

-- 3. Confirm atomic ledger integrity
SELECT idempotency_key, count(*)
FROM public.loyalty_transactions
GROUP BY 1
HAVING count(*) > 1;
-- Expected: 0 rows
```

---

## 3. Manual End-to-End QA Checklist

1. **Public Site**: Load `/`, switch all 5 card themes, click **Simulate Paid Haircut** 5 times → verify unlock banner appears → click redeem → resets to 0.
2. **Owner Onboarding**: Register → complete all 5 wizard steps → upload logo → verify QR downloads as PNG & SVG and counter poster prints cleanly.
3. **Customer QR Join**: Scan counter QR (or open `/join/<token>`) in an incognito mobile window → register → verify redirect to `/card/<token>`. Re-register with the exact same formatted mobile number → verify it returns the existing card instead of creating a duplicate.
4. **Staff Scanner**: Sign in on mobile → open `/staff` → allow camera → scan customer card QR (test torch toggle on mobile & manual search fallback).
5. **5-Stamp Cycle**: Issue 5 paid haircut stamps (waiting >60s or using distinct test customers for cooldown checks) → verify reward unlocks on #5 → verify customer card shows *"Congratulations! Your next haircut is FREE."*
6. **Redemption & Reset**: Redeem free haircut → verify 0 new stamps awarded, balance resets to `0/5`, Cycle advances to `#2`, and all Cycle #1 transactions remain visible.
7. **Tenant Isolation**: Create a second business owner → confirm they see 0 customers, 0 transactions, and receive an error if attempting to look up Business A's customer QR token.
8. **Super Admin**: Verify a normal `business_owner` visiting `/admin` is redirected to `/dashboard`; verify promoted `super_admin` sees platform stats and can disable/re-activate a business.
