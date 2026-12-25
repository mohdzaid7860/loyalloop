# Deployment Guide — LoyalLoop

LoyalLoop compiles to a static Angular Single-Page Application (`dist/loyalloop-app`) and can be hosted for **$0/month** on Netlify, Vercel, or Cloudflare Pages.

> **Important for Mobile QR Scanning:** Modern browsers (`iOS Safari`, `Android Chrome`) require **HTTPS** to access the device camera via `getUserMedia`. All three hosts below provide free automatic HTTPS.

---

## 1. Build for Production

1. Update `src/environments/environment.prod.ts` with your production `appUrl`, `supabase.url`, and `supabase.anonKey`.
2. Verify `npm run build` succeeds cleanly and outputs `dist/loyalloop-app/`.

---

## 2. Hosting Options (Free Tier)

### Option A: Vercel
- Connect your Git repository.
- Build command: `npm run build`
- Output directory: `dist/loyalloop-app`
- Add `vercel.json` at project root for SPA routing:
  ```json
  {
    "rewrites": [{ "source": "/(.*)", "destination": "/index.html" }]
  }
  ```

### Option B: Netlify
- Build command: `npm run build`
- Publish directory: `dist/loyalloop-app`
- Add `src/_redirects` (and include in `angular.json` assets) or `netlify.toml`:
  ```toml
  [[redirects]]
    from = "/*"
    to = "/index.html"
    status = 200
  ```

### Option C: Cloudflare Pages
- Build command: `npm run build`
- Output directory: `dist/loyalloop-app`
- Cloudflare Pages automatically serves `index.html` for unknown SPA routes.

---

## 3. Post-Deployment Security Checklist

- Confirm `src/environments/environment.prod.ts` contains only the **public `anon` key** (never `service_role`).
- Confirm **Supabase → Authentication → URL Configuration** includes your production domain and `/auth/reset-password`.
- Confirm **Confirm email** is enabled for production signups.
- Test `/join/:token` and `/staff` camera scanning on both an **iPhone (Safari)** and an **Android phone (Chrome)**.
- Verify a normal `business_owner` account cannot access `/admin` or call `get_platform_stats()`.
