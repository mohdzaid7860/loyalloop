# Supabase Setup Guide — LoyalLoop

LoyalLoop is 100% compatible with the **Supabase Free Tier**.

---

## 1. Create a Supabase Project

1. Sign in at https://supabase.com and click **New project**.
2. Choose a name (e.g., `loyalloop-mvp`), a strong database password, and the region closest to your salons.
3. Wait ~1–2 minutes for provisioning to finish.

---

## 2. Run the Database Migrations (In Order)

Open **SQL Editor** in your Supabase Dashboard and execute each file from `supabase/migrations/` in exact order:

1. `supabase/migrations/00001_initial_schema.sql` — Creates all 11 tables, enums, indexes, unique constraints, mobile normalization, QR SHA-256 hashing, and profile escalation protection.
2. `supabase/migrations/00002_rls_policies.sql` — Enables Row Level Security on every table and installs strict multi-tenant helper functions (`is_super_admin`, `is_business_owner`, `is_business_member`).
3. `supabase/migrations/00003_loyalty_rpcs.sql` — Creates transactional `SECURITY DEFINER` RPCs for onboarding, QR registration, card lookup, atomic stamp issuance (`FOR UPDATE` + idempotency + 60s cooldown), atomic reward redemption (0 stamps awarded, cycle reset), and super admin stats.
4. `supabase/migrations/00004_storage_and_seed.sql` — Creates the public `business-logos` storage bucket (2 MB limit, image MIME types only) with owner-scoped upload policies.

> Alternatively, if you install the Supabase CLI (`npm i -g supabase`), run:
> ```bash
> supabase link --project-ref YOUR_PROJECT_REF
> supabase db push
> ```

---

## 3. Configure Frontend Environment Variables

Go to **Project Settings → API** and copy:
- **Project URL** (`https://xxxx.supabase.co`)
- **`anon` `public` key**

Paste ONLY those two public values into:
- `src/environments/environment.ts` (for local development)
- `src/environments/environment.prod.ts` (for production deployment)

> **CRITICAL SECURITY RULE:** Never place the `service_role` secret key inside Angular source files, `.env` files committed to git, or frontend hosting variables.

---

## 4. Configure Auth Redirect URLs

In **Authentication → URL Configuration**:
- Set **Site URL** to `http://localhost:4200` (or your production domain).
- Add Redirect URLs:
  - `http://localhost:4200/auth/reset-password`
  - `https://your-production-domain.com/auth/reset-password`

For fast local testing, you may optionally disable "Confirm email" under **Authentication → Providers → Email** (keep it enabled in production).

---

## 5. Promote Your Initial Super Admin Account (Secure Manual Process)

Never allow client signup forms to grant `super_admin`. To create your first super admin:

1. Register a normal account through `/auth/register` (or create a user in **Authentication → Users**).
2. Open **SQL Editor** and run:
   ```sql
   UPDATE public.profiles
   SET role = 'super_admin'
   WHERE email = 'your-admin-email@example.com';
   ```
3. Sign out and sign back in — you will be routed directly to `/admin`.

---

## 6. Linking Staff Accounts

When a business owner adds a staff member under **Dashboard → Staff Management**:
- If that staff member has already signed up with the same email, their `user_id` links automatically.
- Otherwise, after they create their account, link them once in SQL Editor:
  ```sql
  UPDATE public.business_members bm
  SET user_id = p.id
  FROM public.profiles p
  WHERE lower(bm.invited_email) = lower(p.email)
    AND bm.user_id IS NULL;

  UPDATE public.profiles
  SET role = 'staff'
  WHERE email = 'staff@yoursalon.com';
  ```

---

## 7. Optional: Deploy Supabase Edge Functions

The Angular app already invokes the atomic PostgreSQL RPCs directly with full RLS and row locking. If you also want to route calls through **Supabase Edge Functions** (`environment.features.useEdgeFunctions = true`):

```bash
supabase secrets set ALLOWED_ORIGIN=https://your-loyalloop-domain.com
supabase functions deploy issue-stamp
supabase functions deploy redeem-reward
supabase functions deploy register-customer
supabase functions deploy customer-card
```
