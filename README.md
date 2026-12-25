# LoyalLoop — Digital Loyalty & Customer Retention SaaS Platform

> **Turn Every Visit Into a Lasting Relationship.**

LoyalLoop is a multi-tenant, mobile-first digital loyalty platform built for salons and barbershops. Owners launch branded 5-stamp loyalty programs, print reception QR posters, and track real-time retention analytics. Customers join in 10 seconds with no app download or password. Staff scan customer QR cards with their phone camera to issue verified stamps and redeem free haircuts atomically.

---

## Key Features Implemented

### A. Public Website (`/`)
- Conversion-focused SaaS landing page with glass navigation, hero, interactive **live loyalty card demo** (switch all 5 themes & simulate 5-stamp unlock celebration), dual QR showcase, features grid, zero-cost MVP pricing, FAQ accordion, and footer.

### B. Authentication & RBAC (`/auth/*`)
- Business owner registration, login, logout, forgot password, and password reset via **Supabase Auth**.
- Protected routes with `AuthGuard`, `RoleGuard`, and `GuestGuard`.
- Three roles enforced server-side: `super_admin`, `business_owner`, `staff`.

### C. Business Owner Onboarding (`/onboarding`)
- 5-step guided wizard with live loyalty card preview:
  1. Business details (name, category, owner, phone, email, address)
  2. Branding (logo upload to Supabase Storage, brand color, 5 card themes)
  3. Loyalty program (default: 5 paid haircuts = 5 stamps, 6th haircut FREE)
  4. Generate secure opaque business registration QR code
  5. Success screen with PNG/SVG QR download

### D. Business Owner Dashboard (`/dashboard/*`)
- **Overview**: 6 live KPI cards, Chart.js customer growth line chart, active card preview, recent stamp activity, top customers, quick QR studio link.
- **Customers**: Search by name/mobile/ID, filter by status/returning, walk-in registration modal with normalized-mobile duplicate prevention.
- **Customer Detail**: Profile, live digital card & QR, copy/open public card link, issue stamp / redeem reward, transaction & reward history.
- **Loyalty Programs**: Live card theme builder (Indigo Wave, Midnight Gold, Emerald Studio, Velvet Sunset, Arctic Frost), stamp requirement, reward title/description, validity.
- **QR Code Studio**: High-contrast Level H QR with center logo & quiet zone, PNG & SVG downloads, printable branded counter poster (`@media print`), and token rotation.
- **Staff Management**: Add staff/managers, role assignment, activate/deactivate access, stamps issued count.
- **Transactions**: Filterable immutable ledger of stamps, unlocked rewards, and redemptions.
- **Rewards**: Tabs for Ready to Redeem, Redeemed, and Expired rewards.
- **Business Settings & My Profile**: Salon details, logo upload, password update.

### E. Staff Dashboard & Mobile Camera Scanner (`/staff`)
- Mobile-optimized dark scanner UI built with **jsQR** + `getUserMedia`.
- Animated scan frame, camera permission handling, **torch/flashlight toggle** (when device supports it), and **manual customer search fallback**.
- Atomic server-side stamp issuance (`issue_stamp_atomic`) and reward redemption (`redeem_reward_atomic`) with row-level locking (`FOR UPDATE`), idempotency keys, and a 60-second duplicate cooldown.

### F. Customer Loyalty Experience (`/join/:token`, `/card/:token`)
- Public QR registration page branded with the salon's logo and reward rule (no password/app required).
- Returning customers entering the same normalized mobile number are seamlessly redirected to their existing card.
- Mobile-first digital membership card showing stamp progress `[✓][✓][✓][○][○]`, celebratory reward-unlocked banner, private opaque QR code, salon details, and visit history.

### G. Super Admin Panel (`/admin`)
- Protected strictly server-side via `is_super_admin()` RLS & RPC checks.
- Platform KPIs (businesses, customers, staff, transactions, rewards redeemed), business directory with detail modal and disable/activate toggle, and user suspension controls.

---

## Technology Stack

- **Frontend**: Angular **14.2** (standalone components, strict TypeScript, Reactive Forms, RxJS), Tailwind CSS 3.4, Lucide icons (`lucide-angular`), Chart.js 4, `qrcode`, `jsqr`.
- **Backend / Database**: Supabase Auth, PostgreSQL (11 normalized tables + strict multi-tenant RLS + atomic RPCs), Supabase Storage (`business-logos`), Supabase Edge Functions (Deno).
- **Zero Paid Services**: 100% open-source packages and Supabase free-tier compatible.

> **Note on Angular & Node Version:** Your local machine runs **Node.js v16.13.2** and global **Angular CLI 14.2.0**. Per your selection, this project targets **Angular 14.2** so it runs immediately on your existing setup without modifying system Node. When you upgrade to Node.js 20.19+/22.12+, you can run `ng update @angular/core @angular/cli` to upgrade cleanly to Angular 18+/21 LTS.

---

## Quick Start

```bash
# 1. Install dependencies (if not already installed)
npm install --legacy-peer-deps

# 2. Configure Supabase credentials (see SUPABASE_SETUP.md)
#    Edit src/environments/environment.ts with your Project URL & anon key

# 3. Start local dev server
npm start
# Open http://localhost:4200

# 4. Production build
npm run build

# 5. Run critical business logic unit tests
npm run test:ci
```

---

## Project Structure

```text
loyalloop/
├── .env.example
├── README.md
├── SUPABASE_SETUP.md
├── DEPLOYMENT.md
├── TESTING.md
├── supabase/
│   ├── config.toml
│   ├── migrations/
│   │   ├── 00001_initial_schema.sql
│   │   ├── 00002_rls_policies.sql
│   │   ├── 00003_loyalty_rpcs.sql
│   │   └── 00004_storage_and_seed.sql
│   └── functions/
│       ├── _shared/ (cors.ts, supabase.ts)
│       ├── issue-stamp/index.ts
│       ├── redeem-reward/index.ts
│       ├── register-customer/index.ts
│       └── customer-card/index.ts
└── src/
    ├── environments/ (environment.ts, environment.prod.ts)
    └── app/
        ├── app.routes.ts
        ├── core/ (models, services, guards, utils + unit tests)
        ├── shared/ (icons, design system components)
        └── features/ (landing, auth, onboarding, owner, staff, customer, admin)
```

---

## What Works Without Credentials vs. Requires Supabase Credentials

| Capability | Without Supabase Credentials | With Supabase Connected |
| :--- | :---: | :---: |
| Landing page, interactive card theme & stamp demo | ✅ Works live | ✅ Works live |
| All routes, responsive layouts, design system, QR SVG/PNG rendering | ✅ Works live | ✅ Works live |
| Unit tests (`loyalty-logic.spec.ts`) | ✅ Runs locally | ✅ Runs locally |
| Sign up, Login, Password Reset, RBAC Guards | ⚠️ Shows setup banner | ✅ Live |
| Onboarding Wizard, Logo Upload (Storage) | ⚠️ Shows setup banner | ✅ Live |
| Customer QR Registration & Digital Loyalty Card | ⚠️ Shows setup banner | ✅ Live |
| Staff QR Camera Scanning (UI works; lookup requires DB) | ⚠️ Lookup blocked | ✅ Live |
| Atomic Stamp Issuance, Reward Unlock & Redemption | ⚠️ Requires DB RPC | ✅ Live |
| Owner Dashboard KPIs, Charts & Super Admin | ⚠️ Empty state + banner | ✅ Live |

---

## Features Intentionally Deferred (Require Future Credentials / Paid Services)

The database (`loyalty_programs.program_type`, `customers.marketing_consent`, `audit_logs`) is designed to support these later without rewrites:
- Apple Wallet & Google Wallet passes (paid developer accounts)
- WhatsApp Business API & SMS notifications (paid messaging providers)
- Automated marketing & win-back campaigns
- Paid AI recommendations
- Payment gateways (Stripe/Razorpay) & POS integrations
- Paid third-party analytics platforms
