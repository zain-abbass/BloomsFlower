# BLOOMS FLOWER — Supabase Setup & First-Admin Bootstrap

This document explains how to connect the **BLOOMS FLOWER** foundation to your Supabase project and securely create the first administrator account.

## 1. Create a Supabase Project
1. Sign in at [supabase.com](https://supabase.com) and create a new project (choose a nearby region such as Mumbai / `ap-south-1` or Singapore / `ap-southeast-1`).
2. Copy your **Project URL** and **anon public key** from **Project Settings -> API**.
3. Create a `.env` file in the project root from `.env.example`:
   ```env
   VITE_SUPABASE_URL=https://YOUR_PROJECT_REF.supabase.co
   VITE_SUPABASE_ANON_KEY=YOUR_PUBLIC_ANON_KEY
   ```
   > **Security Notice:** Never place the `service_role` key in `.env` or any frontend file.

## 2. Run SQL Scripts (In Exact Order)
Open **SQL Editor** in your Supabase Dashboard and execute:
1. `supabase/schema.sql` — creates all tables (`admin_users`, `categories`, `products`, `event_projects`, `gallery_images`, `deals`, `site_settings`, `payment_settings`, `orders`), indexes, triggers, Row Level Security (RLS) policies, safe public payment RPC (`get_public_payment_methods`), hardened order creation RPC (`create_order`), and default configuration records.
2. `supabase/storage-policies.sql` — creates the 4 storage buckets (`product-images`, `event-images`, `gallery-images`, `site-assets`) with 5 MB size caps, JPG/JPEG/PNG/WebP restrictions, public read policies, and admin-only write/delete policies.
3. `supabase/migrations/20261221_checkout_order_updates.sql` — updates the hardened `submit_order` RPC for server-side price, availability, delivery fee, and enabled payment method validation.

For Cloudflare Pages deployment and the store owner handover guide, see `DEPLOYMENT.md` in the repository root.

## 3. Lock Down Public Signup & Create First Admin
1. Go to **Authentication -> Sign In / Providers** in Supabase and disable **Allow new users to sign up**.
2. Go to **Authentication -> Users -> Add user -> Create new user**.
3. Enter the owner's email and a strong password, and check **Auto Confirm User**.
4. Copy the newly created user's **User UID** (UUID).
5. Run this statement in **SQL Editor**:
   ```sql
   INSERT INTO public.admin_users (user_id, role, is_active, notes)
   VALUES ('<PASTE-USER-UUID-HERE>', 'owner', true, 'Initial store owner');
   ```
6. Visit `/admin/login` in the app and sign in with that email and password.

## 4. Storage Usage Recommendations
- Resize hero and stage photography below 1.5 MB and prefer WebP format before uploading.
- Use consistent lowercase slug-based filenames (e.g., `blush-rose-bouquet-01.webp`) to avoid duplicate uploads.
- Keep `product-images`, `event-images`, `gallery-images`, and `site-assets` strictly separated by asset purpose.
