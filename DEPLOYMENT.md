# BLOOMS FLOWER — Deployment & Owner Handover Guide

This guide covers deploying the **BLOOMS FLOWER** production storefront and admin CMS to **Cloudflare Pages** backed by **Supabase**, plus day-to-day store management instructions for the business owner.

> **Security Notice:** Never commit `.env` files, passwords, API keys, or the Supabase `service_role` key to Git or any frontend configuration.

---

## 1. Environment Variables

Set these variables in local `.env` (for development) and in **Cloudflare Pages → Settings → Environment variables** (for Production and Preview):

| Variable | Description |
| --- | --- |
| `VITE_SUPABASE_URL` | Your Supabase Project URL (`https://<project-ref>.supabase.co`) |
| `VITE_SUPABASE_ANON_KEY` | Your Supabase public `anon` key (safe for browser use with RLS enabled) |

Do **not** add `service_role` anywhere in the frontend build.

---

## 2. Supabase Database & Storage Setup (Exact Order)

In your Supabase Dashboard → **SQL Editor**, run these scripts in order:

1. `supabase/schema.sql` — creates core tables (`admin_users`, `categories`, `products`, `event_projects`, `gallery_images`, `deals`, `site_settings`, `payment_settings`, `orders`), RLS policies, `is_admin()`, triggers, and initial default rows.
2. `supabase/storage-policies.sql` — creates and secures the 4 public-read, admin-write storage buckets:
   - `product-images`
   - `event-images`
   - `gallery-images`
   - `site-assets`
   (5 MB max file size; JPG, JPEG, PNG, WebP only)
3. `supabase/migrations/20261221_checkout_order_updates.sql` — *(optional legacy migration; the `orders` table and RPC are preserved in the database schema but are no longer called by the storefront checkout, which now sends orders directly to WhatsApp).*

### Lock Down Signup & Create the Owner Account
1. In Supabase **Authentication → Sign In / Providers**, disable **Allow new users to sign up**.
2. In **Authentication → Users → Add user → Create new user**, enter the owner's email and a strong password with **Auto Confirm User** checked.
3. Copy the new user's **User UID** and run:
   ```sql
   INSERT INTO public.admin_users (user_id, role, is_active, notes)
   VALUES ('<PASTE-USER-UUID-HERE>', 'owner', true, 'Initial store owner');
   ```

See `supabase/SETUP.md` for additional Supabase notes.

---

## 3. Deploying to Cloudflare Pages

1. Push this repository to GitHub (or connect your Git provider in Cloudflare Pages).
2. Create a new **Pages** project and configure:
   - **Framework preset:** Vite (or None)
   - **Build command:** `npm run build`
   - **Build output directory:** `dist`
   - **Node version environment variable:** `NODE_VERSION = 20` (or newer LTS)
3. Add `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` under **Settings → Environment variables**.
4. **SPA Routing:** `public/_redirects` is already included (`/* /index.html 200`), so direct navigation to `/shop`, `/product/:slug`, `/wedding-events`, `/gallery`, `/about`, `/contact`, `/admin`, and `/admin/login` resolves cleanly on Cloudflare Pages.
5. **Custom Domain & SEO Files (Required Before Launch):**
   Replace `https://YOUR-DOMAIN.com` with your live production domain in:
   - `public/robots.txt` (Sitemap URL)
   - `public/sitemap.xml` (all `<loc>` entries)
   Then rebuild and redeploy so search engines crawl the real domain.

---

## 4. Store Owner Handover Guide (`/admin`)

The admin dashboard is **not** linked in the public footer. Access it directly at:

`https://<your-domain>/admin`

Unauthenticated visitors are redirected to `/admin/login`. All changes made in the dashboard save directly to Supabase and appear on the live storefront.

### The 8 Management Modules

1. **Dashboard** — Quick overview of catalog counts, published events, active deals, and shortcuts to management sections.
2. **Products Management** — Add, edit, upload images, set prices/sale prices, toggle availability/featured flags, and delete bouquets or gifts.
3. **Categories Management** — Create, reorder, rename, toggle visibility, and manage shop categories.
4. **Event Portfolio & Gallery** — Publish or unpublish wedding & event projects, upload project cover images and gallery photos, and manage the public `/gallery` showcase.
5. **Deals & Offers** — Create promotional offers, seasonal discounts, and bundle deals displayed on the storefront.
6. **Website Settings** — Update business name, tagline, description, opening hours, primary/secondary phone numbers, WhatsApp number, email, shop address, service areas, social links, hero banner content, About story, delivery summary/cities/charges, and optional custom Google Maps embed/directions links. *(When the address changes without a custom embed override, the map updates automatically.)*
7. **Payment Settings** — Configure manually verified payment methods (e.g., Bank Transfer, JazzCash, EasyPaisa, Cash on Delivery) and customer instructions. Customers share payment receipt screenshots directly via WhatsApp; the site does not track online payment status.
8. **SEO Settings** — Manage default and per-page titles, meta descriptions, OpenGraph sharing text/image, and custom favicon URL.

---

## 5. How Customer Orders & Event Inquiries Work

- **Retail Orders (`/checkout`):** Orders are sent **directly to WhatsApp (`923061065700`)** and are **not** stored in Supabase. Before opening WhatsApp, checkout validates customer fields, payment method, and live product availability/prices from Supabase, calculates subtotal, delivery charges (when configured), and grand total, and includes instructions for only the selected payment method. The cart is not cleared automatically because the website cannot confirm whether the customer pressed **Send** inside WhatsApp.
- **Wedding & Event Inquiries (`/wedding-events`):** Inquiries are **WhatsApp-only** (not stored in the database). When a customer submits the validated inquiry form, their formatted details open in WhatsApp ready to press **Send**. Fallback copy-number and copy-message buttons are provided.

---

## 6. Pre-Launch Verification Checklist

- [ ] SQL scripts executed in exact order (`schema.sql` → `storage-policies.sql`; legacy checkout migration is optional and unused by storefront).
- [ ] Public signup disabled in Supabase Auth and owner account added to `public.admin_users`.
- [ ] `https://YOUR-DOMAIN.com` replaced in `public/robots.txt` and `public/sitemap.xml`.
- [ ] Live upload tested in all 4 storage buckets from `/admin` (JPG/WebP under 5 MB).
- [ ] End-to-end test completed for adding a product, updating Website Settings, opening a prefilled WhatsApp order from `/checkout` (verifying no row is created in `orders`), and opening a prefilled WhatsApp event inquiry.
- [ ] OpenGraph image uploaded in **SEO Settings** (recommended `1200×630` WebP/JPG) and custom domain verified on Google Search Console.
