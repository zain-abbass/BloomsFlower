-- ==============================================================================
-- BLOOMS FLOWER — Production PostgreSQL Schema & Row Level Security (RLS)
-- Execution Order:
--   1. Run this file (`supabase/schema.sql`) in Supabase SQL Editor.
--   2. Run `supabase/storage-policies.sql` in Supabase SQL Editor.
--   3. Create your first admin user in Supabase Auth (Authentication -> Users).
--   4. Insert that user's UUID into `public.admin_users` via SQL Editor (see bottom).
-- ==============================================================================

-- Enable required extensions
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- ==============================================================================
-- 0. SHARED TRIGGER FUNCTION: updated_at
-- ==============================================================================
CREATE OR REPLACE FUNCTION public.handle_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = public
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

-- ==============================================================================
-- 1. ADMIN AUTHORIZATION TABLE & HELPER
--    Never allow public signup or client-side writes to this table.
--    Only database owners / SQL Editor can grant or revoke admin access.
-- ==============================================================================
CREATE TABLE IF NOT EXISTS public.admin_users (
  user_id     UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  role        TEXT NOT NULL DEFAULT 'admin' CHECK (role IN ('owner', 'admin')),
  is_active   BOOLEAN NOT NULL DEFAULT true,
  notes       TEXT,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.admin_users ENABLE ROW LEVEL SECURITY;

-- Drop existing policies safely for idempotent execution
DROP POLICY IF EXISTS "admin_users_read_own" ON public.admin_users;

-- An authenticated user may check only their own admin record (to verify access).
-- No INSERT, UPDATE, or DELETE policies exist for anon or authenticated roles.
CREATE POLICY "admin_users_read_own"
  ON public.admin_users
  FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

-- Security-definer helper evaluated inside RLS policies across all tables.
CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, auth
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.admin_users au
    WHERE au.user_id = auth.uid()
      AND au.is_active = true
  );
$$;

REVOKE ALL ON FUNCTION public.is_admin() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.is_admin() TO anon, authenticated;

-- ==============================================================================
-- 2. CATEGORIES
-- ==============================================================================
CREATE TABLE IF NOT EXISTS public.categories (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name          TEXT NOT NULL CHECK (char_length(trim(name)) > 0),
  slug          TEXT NOT NULL UNIQUE CHECK (slug ~ '^[a-z0-9]+(?:-[a-z0-9]+)*$'),
  description   TEXT,
  image_url     TEXT,
  display_order INTEGER NOT NULL DEFAULT 0,
  is_active     BOOLEAN NOT NULL DEFAULT true,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_categories_active_order
  ON public.categories (is_active, display_order);

DROP TRIGGER IF EXISTS trg_categories_updated_at ON public.categories;
CREATE TRIGGER trg_categories_updated_at
  BEFORE UPDATE ON public.categories
  FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

ALTER TABLE public.categories ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "categories_public_read_active" ON public.categories;
DROP POLICY IF EXISTS "categories_admin_all" ON public.categories;

CREATE POLICY "categories_public_read_active"
  ON public.categories
  FOR SELECT
  TO anon, authenticated
  USING (is_active = true OR public.is_admin());

CREATE POLICY "categories_admin_all"
  ON public.categories
  FOR ALL
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- ==============================================================================
-- 3. PRODUCTS
-- ==============================================================================
CREATE TABLE IF NOT EXISTS public.products (
  id                UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  category_id       UUID REFERENCES public.categories(id) ON DELETE SET NULL,
  name              TEXT NOT NULL CHECK (char_length(trim(name)) > 0),
  slug              TEXT NOT NULL UNIQUE CHECK (slug ~ '^[a-z0-9]+(?:-[a-z0-9]+)*$'),
  description       TEXT,
  short_description TEXT,
  price             NUMERIC(12, 2) NOT NULL CHECK (price >= 0),
  compare_at_price  NUMERIC(12, 2) CHECK (compare_at_price IS NULL OR compare_at_price >= 0),
  images            JSONB NOT NULL DEFAULT '[]'::jsonb CHECK (jsonb_typeof(images) = 'array'),
  is_featured       BOOLEAN NOT NULL DEFAULT false,
  is_available      BOOLEAN NOT NULL DEFAULT true,
  is_active         BOOLEAN NOT NULL DEFAULT true,
  stock_status      TEXT NOT NULL DEFAULT 'in_stock'
                    CHECK (stock_status IN ('in_stock', 'low_stock', 'made_to_order', 'out_of_stock')),
  display_order     INTEGER NOT NULL DEFAULT 0,
  created_at        TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at        TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_products_category_active
  ON public.products (category_id, is_active, display_order);
CREATE INDEX IF NOT EXISTS idx_products_featured
  ON public.products (is_featured, is_active) WHERE is_featured = true;

DROP TRIGGER IF EXISTS trg_products_updated_at ON public.products;
CREATE TRIGGER trg_products_updated_at
  BEFORE UPDATE ON public.products
  FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

ALTER TABLE public.products ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "products_public_read_active" ON public.products;
DROP POLICY IF EXISTS "products_admin_all" ON public.products;

CREATE POLICY "products_public_read_active"
  ON public.products
  FOR SELECT
  TO anon, authenticated
  USING (is_active = true OR public.is_admin());

CREATE POLICY "products_admin_all"
  ON public.products
  FOR ALL
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- ==============================================================================
-- 4. EVENT PROJECTS
-- ==============================================================================
CREATE TABLE IF NOT EXISTS public.event_projects (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title           TEXT NOT NULL CHECK (char_length(trim(title)) > 0),
  slug            TEXT NOT NULL UNIQUE CHECK (slug ~ '^[a-z0-9]+(?:-[a-z0-9]+)*$'),
  category        TEXT NOT NULL,
  description     TEXT,
  location        TEXT,
  cover_image     TEXT,
  gallery_images  JSONB NOT NULL DEFAULT '[]'::jsonb CHECK (jsonb_typeof(gallery_images) = 'array'),
  is_featured     BOOLEAN NOT NULL DEFAULT false,
  is_published    BOOLEAN NOT NULL DEFAULT false,
  display_order   INTEGER NOT NULL DEFAULT 0,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at      TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_event_projects_published_order
  ON public.event_projects (is_published, display_order);
CREATE INDEX IF NOT EXISTS idx_event_projects_category
  ON public.event_projects (category, is_published);

DROP TRIGGER IF EXISTS trg_event_projects_updated_at ON public.event_projects;
CREATE TRIGGER trg_event_projects_updated_at
  BEFORE UPDATE ON public.event_projects
  FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

ALTER TABLE public.event_projects ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "event_projects_public_read_published" ON public.event_projects;
DROP POLICY IF EXISTS "event_projects_admin_all" ON public.event_projects;

CREATE POLICY "event_projects_public_read_published"
  ON public.event_projects
  FOR SELECT
  TO anon, authenticated
  USING (is_published = true OR public.is_admin());

CREATE POLICY "event_projects_admin_all"
  ON public.event_projects
  FOR ALL
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- ==============================================================================
-- 5. GALLERY IMAGES
-- ==============================================================================
CREATE TABLE IF NOT EXISTS public.gallery_images (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  image_url     TEXT NOT NULL,
  title         TEXT,
  description   TEXT,
  category      TEXT,
  display_order INTEGER NOT NULL DEFAULT 0,
  is_published  BOOLEAN NOT NULL DEFAULT true,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_gallery_images_published_order
  ON public.gallery_images (is_published, display_order);

ALTER TABLE public.gallery_images ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "gallery_images_public_read_published" ON public.gallery_images;
DROP POLICY IF EXISTS "gallery_images_admin_all" ON public.gallery_images;

CREATE POLICY "gallery_images_public_read_published"
  ON public.gallery_images
  FOR SELECT
  TO anon, authenticated
  USING (is_published = true OR public.is_admin());

CREATE POLICY "gallery_images_admin_all"
  ON public.gallery_images
  FOR ALL
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- ==============================================================================
-- 6. DEALS & OFFERS
-- ==============================================================================
CREATE TABLE IF NOT EXISTS public.deals (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title           TEXT NOT NULL CHECK (char_length(trim(title)) > 0),
  description     TEXT,
  image_url       TEXT,
  discount_type   TEXT NOT NULL CHECK (discount_type IN ('percentage', 'fixed_amount', 'bundle', 'free_delivery')),
  discount_value  NUMERIC(12, 2) CHECK (discount_value IS NULL OR discount_value >= 0),
  start_date      TIMESTAMPTZ,
  end_date        TIMESTAMPTZ,
  is_active       BOOLEAN NOT NULL DEFAULT true,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT chk_deals_date_window CHECK (end_date IS NULL OR start_date IS NULL OR end_date >= start_date)
);

CREATE INDEX IF NOT EXISTS idx_deals_active_window
  ON public.deals (is_active, start_date, end_date);

DROP TRIGGER IF EXISTS trg_deals_updated_at ON public.deals;
CREATE TRIGGER trg_deals_updated_at
  BEFORE UPDATE ON public.deals
  FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

ALTER TABLE public.deals ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "deals_public_read_active" ON public.deals;
DROP POLICY IF EXISTS "deals_admin_all" ON public.deals;

CREATE POLICY "deals_public_read_active"
  ON public.deals
  FOR SELECT
  TO anon, authenticated
  USING (
    public.is_admin()
    OR (
      is_active = true
      AND (start_date IS NULL OR start_date <= now())
      AND (end_date IS NULL OR end_date >= now())
    )
  );

CREATE POLICY "deals_admin_all"
  ON public.deals
  FOR ALL
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- ==============================================================================
-- 7. SITE SETTINGS (Business info, hero copy, delivery info, SEO settings)
-- ==============================================================================
CREATE TABLE IF NOT EXISTS public.site_settings (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  setting_key   TEXT NOT NULL UNIQUE,
  setting_group TEXT NOT NULL DEFAULT 'general'
                CHECK (setting_group IN ('general', 'contact', 'social', 'hero', 'about', 'delivery', 'seo')),
  value         JSONB NOT NULL DEFAULT '{}'::jsonb,
  is_public     BOOLEAN NOT NULL DEFAULT true,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_site_settings_group
  ON public.site_settings (setting_group, is_public);

DROP TRIGGER IF EXISTS trg_site_settings_updated_at ON public.site_settings;
CREATE TRIGGER trg_site_settings_updated_at
  BEFORE UPDATE ON public.site_settings
  FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

ALTER TABLE public.site_settings ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "site_settings_public_read" ON public.site_settings;
DROP POLICY IF EXISTS "site_settings_admin_all" ON public.site_settings;

CREATE POLICY "site_settings_public_read"
  ON public.site_settings
  FOR SELECT
  TO anon, authenticated
  USING (is_public = true OR public.is_admin());

CREATE POLICY "site_settings_admin_all"
  ON public.site_settings
  FOR ALL
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- ==============================================================================
-- 8. PAYMENT SETTINGS (COD, JazzCash, EasyPaisa, Bank Transfer)
--    Direct table access is strictly admin-only so private or disabled account
--    details can NEVER be queried publicly. Customers read only enabled methods
--    via the public RPC `get_public_payment_methods()`.
-- ==============================================================================
CREATE TABLE IF NOT EXISTS public.payment_settings (
  id                       UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  payment_method           TEXT NOT NULL UNIQUE
                           CHECK (payment_method IN ('cod', 'jazzcash', 'easypaisa', 'bank_transfer')),
  is_enabled               BOOLEAN NOT NULL DEFAULT false,
  display_name             TEXT NOT NULL,
  payment_instructions     TEXT,
  -- JazzCash / EasyPaisa fields
  account_holder_name      TEXT,
  mobile_number            TEXT,
  account_number           TEXT,
  -- Bank Transfer fields
  bank_name                TEXT,
  account_title            TEXT,
  iban                     TEXT,
  branch_name              TEXT,
  -- Receipt verification instruction
  receipt_whatsapp_number  TEXT,
  display_order            INTEGER NOT NULL DEFAULT 0,
  created_at               TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at               TIMESTAMPTZ NOT NULL DEFAULT now()
);

DROP TRIGGER IF EXISTS trg_payment_settings_updated_at ON public.payment_settings;
CREATE TRIGGER trg_payment_settings_updated_at
  BEFORE UPDATE ON public.payment_settings
  FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

ALTER TABLE public.payment_settings ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "payment_settings_admin_all" ON public.payment_settings;

-- Strictly admin-only direct access
CREATE POLICY "payment_settings_admin_all"
  ON public.payment_settings
  FOR ALL
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- Safe public checkout RPC returning ONLY enabled payment methods & instruction fields
CREATE OR REPLACE FUNCTION public.get_public_payment_methods()
RETURNS TABLE (
  payment_method          TEXT,
  display_name            TEXT,
  payment_instructions    TEXT,
  account_holder_name     TEXT,
  mobile_number           TEXT,
  account_number          TEXT,
  bank_name               TEXT,
  account_title           TEXT,
  iban                    TEXT,
  branch_name             TEXT,
  receipt_whatsapp_number TEXT
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT
    ps.payment_method,
    ps.display_name,
    ps.payment_instructions,
    CASE WHEN ps.payment_method IN ('jazzcash', 'easypaisa') THEN ps.account_holder_name ELSE NULL END,
    CASE WHEN ps.payment_method IN ('jazzcash', 'easypaisa') THEN ps.mobile_number ELSE NULL END,
    CASE WHEN ps.payment_method IN ('jazzcash', 'easypaisa', 'bank_transfer') THEN ps.account_number ELSE NULL END,
    CASE WHEN ps.payment_method = 'bank_transfer' THEN ps.bank_name ELSE NULL END,
    CASE WHEN ps.payment_method = 'bank_transfer' THEN ps.account_title ELSE NULL END,
    CASE WHEN ps.payment_method = 'bank_transfer' THEN ps.iban ELSE NULL END,
    CASE WHEN ps.payment_method = 'bank_transfer' THEN ps.branch_name ELSE NULL END,
    ps.receipt_whatsapp_number
  FROM public.payment_settings ps
  WHERE ps.is_enabled = true
  ORDER BY ps.display_order ASC, ps.payment_method ASC;
$$;

REVOKE ALL ON FUNCTION public.get_public_payment_methods() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_public_payment_methods() TO anon, authenticated;

-- ==============================================================================
-- 9. ORDERS (Prepared for customer checkout phase — NO admin orders module)
--    Zero public SELECT / UPDATE / DELETE access.
--    Customers submit orders through the server-validated `create_order` RPC.
-- ==============================================================================
CREATE TABLE IF NOT EXISTS public.orders (
  id                UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_reference   TEXT NOT NULL UNIQUE,
  customer_name     TEXT NOT NULL CHECK (char_length(trim(customer_name)) >= 2),
  customer_phone    TEXT NOT NULL CHECK (char_length(trim(customer_phone)) >= 7),
  recipient_name    TEXT,
  delivery_city     TEXT NOT NULL,
  delivery_address  TEXT NOT NULL CHECK (char_length(trim(delivery_address)) >= 5),
  delivery_date     DATE,
  delivery_time     TEXT,
  card_message      TEXT,
  payment_method    TEXT NOT NULL
                    CHECK (payment_method IN ('cod', 'jazzcash', 'easypaisa', 'bank_transfer')),
  payment_status    TEXT NOT NULL DEFAULT 'pending'
                    CHECK (payment_status IN ('pending', 'awaiting_verification', 'paid', 'refunded')),
  order_status      TEXT NOT NULL DEFAULT 'pending'
                    CHECK (order_status IN ('pending', 'confirmed', 'preparing', 'out_for_delivery', 'delivered', 'cancelled')),
  subtotal          NUMERIC(12, 2) NOT NULL CHECK (subtotal >= 0),
  delivery_charges  NUMERIC(12, 2) NOT NULL DEFAULT 0 CHECK (delivery_charges >= 0),
  total_amount      NUMERIC(12, 2) NOT NULL CHECK (total_amount >= 0),
  items             JSONB NOT NULL CHECK (jsonb_typeof(items) = 'array' AND jsonb_array_length(items) > 0),
  created_at        TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_orders_reference ON public.orders (order_reference);
CREATE INDEX IF NOT EXISTS idx_orders_created_at ON public.orders (created_at DESC);

ALTER TABLE public.orders ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "orders_admin_read" ON public.orders;
DROP POLICY IF EXISTS "orders_admin_update" ON public.orders;

-- No public SELECT, INSERT, UPDATE, or DELETE policies on orders table.
CREATE POLICY "orders_admin_read"
  ON public.orders
  FOR SELECT
  TO authenticated
  USING (public.is_admin());

CREATE POLICY "orders_admin_update"
  ON public.orders
  FOR UPDATE
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- Hardened order-creation RPC for the upcoming checkout prompt.
-- Recomputes authoritative prices from public.products and forces pending status.
CREATE OR REPLACE FUNCTION public.create_order(
  p_customer_name    TEXT,
  p_customer_phone   TEXT,
  p_recipient_name   TEXT,
  p_delivery_city    TEXT,
  p_delivery_address TEXT,
  p_delivery_date    DATE,
  p_delivery_time    TEXT,
  p_card_message     TEXT,
  p_payment_method   TEXT,
  p_items            JSONB
)
RETURNS TABLE (
  order_reference  TEXT,
  subtotal         NUMERIC,
  delivery_charges NUMERIC,
  total_amount     NUMERIC
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_item          JSONB;
  v_product_id    UUID;
  v_qty           INTEGER;
  v_product       RECORD;
  v_line_items    JSONB := '[]'::jsonb;
  v_subtotal      NUMERIC(12, 2) := 0;
  v_delivery_fee  NUMERIC(12, 2) := 0;
  v_total         NUMERIC(12, 2) := 0;
  v_reference     TEXT;
  v_method_ok     BOOLEAN;
BEGIN
  IF p_payment_method NOT IN ('cod', 'jazzcash', 'easypaisa', 'bank_transfer') THEN
    RAISE EXCEPTION 'Invalid payment method';
  END IF;

  SELECT EXISTS (
    SELECT 1 FROM public.payment_settings
    WHERE payment_method = p_payment_method AND is_enabled = true
  ) INTO v_method_ok;

  IF NOT v_method_ok THEN
    RAISE EXCEPTION 'Selected payment method is currently unavailable';
  END IF;

  IF p_items IS NULL OR jsonb_typeof(p_items) <> 'array' OR jsonb_array_length(p_items) = 0 THEN
    RAISE EXCEPTION 'Order must contain at least one item';
  END IF;

  FOR v_item IN SELECT * FROM jsonb_array_elements(p_items)
  LOOP
    v_product_id := (v_item->>'product_id')::uuid;
    v_qty := (v_item->>'quantity')::integer;

    IF v_qty IS NULL OR v_qty <= 0 OR v_qty > 100 THEN
      RAISE EXCEPTION 'Invalid item quantity';
    END IF;

    SELECT id, name, slug, price, is_active, is_available
    INTO v_product
    FROM public.products
    WHERE id = v_product_id;

    IF NOT FOUND OR NOT v_product.is_active OR NOT v_product.is_available THEN
      RAISE EXCEPTION 'One or more products are no longer available';
    END IF;

    v_subtotal := v_subtotal + (v_product.price * v_qty);
    v_line_items := v_line_items || jsonb_build_object(
      'product_id', v_product.id,
      'name', v_product.name,
      'slug', v_product.slug,
      'unit_price', v_product.price,
      'quantity', v_qty,
      'line_total', v_product.price * v_qty
    );
  END LOOP;

  -- Delivery fee can be refined in checkout prompt via site_settings
  v_delivery_fee := 0;
  v_total := v_subtotal + v_delivery_fee;

  v_reference := 'BF-' || to_char(now(), 'YYYYMMDD') || '-' ||
                 upper(substr(encode(gen_random_bytes(3), 'hex'), 1, 6));

  INSERT INTO public.orders (
    order_reference, customer_name, customer_phone, recipient_name,
    delivery_city, delivery_address, delivery_date, delivery_time,
    card_message, payment_method, payment_status, order_status,
    subtotal, delivery_charges, total_amount, items
  ) VALUES (
    v_reference, trim(p_customer_name), trim(p_customer_phone),
    NULLIF(trim(COALESCE(p_recipient_name, '')), ''),
    trim(p_delivery_city), trim(p_delivery_address), p_delivery_date,
    NULLIF(trim(COALESCE(p_delivery_time, '')), ''),
    NULLIF(trim(COALESCE(p_card_message, '')), ''),
    p_payment_method,
    CASE WHEN p_payment_method = 'cod' THEN 'pending' ELSE 'awaiting_verification' END,
    'pending',
    v_subtotal, v_delivery_fee, v_total, v_line_items
  );

  RETURN QUERY SELECT v_reference, v_subtotal, v_delivery_fee, v_total;
END;
$$;

REVOKE ALL ON FUNCTION public.create_order(TEXT, TEXT, TEXT, TEXT, TEXT, DATE, TEXT, TEXT, TEXT, JSONB) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.create_order(TEXT, TEXT, TEXT, TEXT, TEXT, DATE, TEXT, TEXT, TEXT, JSONB) TO anon, authenticated;

-- ==============================================================================
-- 10. INITIAL SEED RECORDS (Idempotent — real business defaults only)
-- ==============================================================================
INSERT INTO public.payment_settings (payment_method, is_enabled, display_name, payment_instructions, receipt_whatsapp_number, display_order)
VALUES
  ('cod', true, 'Cash on Delivery', 'Pay in cash when your flowers or gift hamper are delivered in Daska, Sialkot, or Gujranwala.', '+92 306 1065700', 1),
  ('jazzcash', false, 'JazzCash Transfer', 'Transfer the exact order total and send your payment screenshot on WhatsApp to confirm dispatch.', '+92 306 1065700', 2),
  ('easypaisa', false, 'EasyPaisa Transfer', 'Transfer the exact order total and share your payment screenshot on WhatsApp to confirm your order.', '+92 306 1065700', 3),
  ('bank_transfer', false, 'Bank Transfer', 'Send payment to our business bank account and share the transfer receipt on WhatsApp.', '+92 306 1065700', 4)
ON CONFLICT (payment_method) DO NOTHING;

INSERT INTO public.site_settings (setting_key, setting_group, value, is_public)
VALUES
  ('business_profile', 'general', '{
    "business_name": "BLOOMS FLOWER",
    "tagline": "Making Every Moment Bloom.",
    "logo_url": "",
    "business_hours": "Open Daily · 9:00 AM – 10:00 PM"
  }'::jsonb, true),
  ('contact_info', 'contact', '{
    "primary_phone": "+92 306 1065700",
    "secondary_phone": "+92 300 1813839",
    "whatsapp_number": "+92 306 1065700",
    "address": "Jinnah Chowk, Circular Road, Daska, Punjab, Pakistan, 51010",
    "service_areas": ["Daska", "Sialkot", "Gujranwala"]
  }'::jsonb, true),
  ('social_links', 'social', '{
    "instagram_handle": "@bloomsflowerevents",
    "instagram_url": "https://instagram.com/bloomsflowerevents",
    "facebook_name": "Anwar Sons Events Planner / Blooms Flower",
    "facebook_url": ""
  }'::jsonb, true),
  ('hero_content', 'hero', '{
    "headline": "Making Every Moment Bloom.",
    "subheadline": "Bespoke fresh bouquets, curated luxury gifts, bridal floral jewelry, and architectural wedding decor crafted in Daska.",
    "cta_primary_label": "Explore Collection",
    "cta_secondary_label": "Plan Your Event"
  }'::jsonb, true),
  ('delivery_info', 'delivery', '{
    "summary": "Same-day floral delivery across Daska and scheduled delivery throughout Sialkot and Gujranwala.",
    "cities": ["Daska", "Sialkot", "Gujranwala"]
  }'::jsonb, true),
  ('about_text', 'about', '{
    "story": "Located at Jinnah Chowk, Circular Road in Daska, Blooms Flower brings together fresh botanical artistry, thoughtful gifting, and full-scale wedding decoration alongside Anwar Sons Events Planner."
  }'::jsonb, true),
  ('seo_defaults', 'seo', '{
    "meta_title": "BLOOMS FLOWER — Luxury Florist & Wedding Decoration, Daska",
    "meta_description": "Fresh flower bouquets, luxury gifting, bridal floral jewelry, and wedding stage decoration across Daska, Sialkot, and Gujranwala.",
    "og_image": ""
  }'::jsonb, true)
ON CONFLICT (setting_key) DO NOTHING;

-- ==============================================================================
-- 11. BOOTSTRAP YOUR FIRST ADMINISTRATOR (RUN MANUALLY AFTER CREATING USER)
-- ==============================================================================
-- Step A: Go to Supabase Dashboard -> Authentication -> Users -> Add user
--         (Disable "Allow new users to sign up" in Auth settings!)
-- Step B: Copy the newly created user's UUID and run:
--
--   INSERT INTO public.admin_users (user_id, role, is_active, notes)
--   VALUES ('<PASTE-USER-UUID-HERE>', 'owner', true, 'Initial store owner');
-- ==============================================================================
