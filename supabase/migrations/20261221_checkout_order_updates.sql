-- ==============================================================================
-- BLOOMS FLOWER — Additive Migration: Secure Checkout & Order Confirmation RPC
-- Safe to run on an existing Supabase database.
-- Does NOT drop tables, delete data, or modify RLS access boundaries.
-- Note: The pre-existing `payment_status` column on `public.orders` is left
-- untouched strictly to avoid breaking existing schema dependencies. The new
-- `submit_order` RPC does NOT accept, return, or expose payment status values.
-- ==============================================================================

-- 1. Add missing checkout contact columns safely
ALTER TABLE public.orders
  ADD COLUMN IF NOT EXISTS whatsapp_number TEXT,
  ADD COLUMN IF NOT EXISTS delivery_instructions TEXT;

-- 2. Allow 'pending_confirmation' business order status safely (preserving existing values)
DO $$
DECLARE
  v_constraint_name TEXT;
BEGIN
  SELECT con.conname INTO v_constraint_name
  FROM pg_constraint con
  JOIN pg_class rel ON rel.oid = con.conrelid
  JOIN pg_namespace nsp ON nsp.oid = rel.relnamespace
  WHERE nsp.nspname = 'public'
    AND rel.relname = 'orders'
    AND con.contype = 'c'
    AND pg_get_constraintdef(con.oid) LIKE '%order_status%';

  IF v_constraint_name IS NOT NULL THEN
    EXECUTE format('ALTER TABLE public.orders DROP CONSTRAINT %I', v_constraint_name);
  END IF;

  ALTER TABLE public.orders
    ADD CONSTRAINT orders_order_status_check
    CHECK (
      order_status IN (
        'pending_confirmation',
        'pending',
        'confirmed',
        'preparing',
        'out_for_delivery',
        'delivered',
        'cancelled'
      )
    );
END;
$$;

ALTER TABLE public.orders
  ALTER COLUMN order_status SET DEFAULT 'pending_confirmation';

-- 3. Concurrency-safe sequence for readable order references (e.g. BF-2026-000001)
CREATE SEQUENCE IF NOT EXISTS public.order_reference_seq START 1 INCREMENT 1;

-- 4. Hardened server-side order submission RPC
--    All prices, subtotals, delivery charges, availability, and enabled payment
--    methods are validated and computed exclusively inside PostgreSQL.
CREATE OR REPLACE FUNCTION public.submit_order(
  p_customer_name         TEXT,
  p_customer_phone        TEXT,
  p_whatsapp_number       TEXT,
  p_delivery_city         TEXT,
  p_delivery_address      TEXT,
  p_delivery_instructions TEXT,
  p_payment_method        TEXT,
  p_items                 JSONB
)
RETURNS TABLE (
  order_reference  TEXT,
  order_status     TEXT,
  subtotal         NUMERIC,
  delivery_charges NUMERIC,
  total_amount     NUMERIC,
  items            JSONB,
  created_at       TIMESTAMPTZ
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_name             TEXT := trim(COALESCE(p_customer_name, ''));
  v_phone            TEXT := trim(COALESCE(p_customer_phone, ''));
  v_whatsapp         TEXT := trim(COALESCE(p_whatsapp_number, ''));
  v_city             TEXT := trim(COALESCE(p_delivery_city, ''));
  v_address          TEXT := trim(COALESCE(p_delivery_address, ''));
  v_instructions     TEXT := NULLIF(trim(COALESCE(p_delivery_instructions, '')), '');
  v_item             JSONB;
  v_raw_product_id   TEXT;
  v_product_id       UUID;
  v_qty              INTEGER;
  v_qty_map          JSONB := '{}'::jsonb;
  v_product          RECORD;
  v_line_items       JSONB := '[]'::jsonb;
  v_subtotal         NUMERIC(12, 2) := 0;
  v_delivery_fee     NUMERIC(12, 2) := 0;
  v_delivery_cfg     JSONB;
  v_city_fee_text    TEXT;
  v_default_fee_text TEXT;
  v_total            NUMERIC(12, 2) := 0;
  v_reference        TEXT;
  v_method_ok        BOOLEAN;
  v_created_at       TIMESTAMPTZ;
  v_phone_digits     TEXT;
  v_wa_digits        TEXT;
BEGIN
  -- Validate customer identity & address fields
  IF char_length(v_name) < 2 OR char_length(v_name) > 120 THEN
    RAISE EXCEPTION 'Please enter a valid full name (2 to 120 characters).';
  END IF;

  v_phone_digits := regexp_replace(v_phone, '[^0-9]', '', 'g');
  IF char_length(v_phone_digits) < 10 OR char_length(v_phone_digits) > 15 THEN
    RAISE EXCEPTION 'Please enter a valid Pakistani mobile number.';
  END IF;

  IF v_whatsapp = '' THEN
    v_whatsapp := v_phone;
  END IF;
  v_wa_digits := regexp_replace(v_whatsapp, '[^0-9]', '', 'g');
  IF char_length(v_wa_digits) < 10 OR char_length(v_wa_digits) > 15 THEN
    RAISE EXCEPTION 'Please enter a valid WhatsApp number.';
  END IF;

  IF char_length(v_city) < 2 OR char_length(v_city) > 80 THEN
    RAISE EXCEPTION 'Please enter a valid delivery city.';
  END IF;

  IF char_length(v_address) < 5 OR char_length(v_address) > 300 THEN
    RAISE EXCEPTION 'Please enter a complete delivery address (at least 5 characters).';
  END IF;

  IF v_instructions IS NOT NULL AND char_length(v_instructions) > 500 THEN
    RAISE EXCEPTION 'Delivery instructions must be 500 characters or fewer.';
  END IF;

  -- Validate payment method exists and is currently enabled by admin
  IF p_payment_method NOT IN ('cod', 'jazzcash', 'easypaisa', 'bank_transfer') THEN
    RAISE EXCEPTION 'Please select a valid payment method.';
  END IF;

  SELECT EXISTS (
    SELECT 1
    FROM public.payment_settings ps
    WHERE ps.payment_method = p_payment_method
      AND ps.is_enabled = true
  ) INTO v_method_ok;

  IF NOT v_method_ok THEN
    RAISE EXCEPTION 'The selected payment method is currently unavailable.';
  END IF;

  -- Validate items payload and safely aggregate duplicate product IDs
  IF p_items IS NULL OR jsonb_typeof(p_items) <> 'array' OR jsonb_array_length(p_items) = 0 THEN
    RAISE EXCEPTION 'Your cart is empty. Please add at least one product.';
  END IF;

  IF jsonb_array_length(p_items) > 50 THEN
    RAISE EXCEPTION 'Too many line items in a single order.';
  END IF;

  FOR v_item IN SELECT * FROM jsonb_array_elements(p_items)
  LOOP
    v_raw_product_id := v_item->>'product_id';
    IF v_raw_product_id IS NULL OR v_raw_product_id !~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' THEN
      RAISE EXCEPTION 'Invalid product identifier.';
    END IF;

    IF (v_item->>'quantity') IS NULL OR (v_item->>'quantity') !~ '^[0-9]+$' THEN
      RAISE EXCEPTION 'Invalid item quantity.';
    END IF;

    v_qty := (v_item->>'quantity')::integer;
    IF v_qty < 1 OR v_qty > 100 THEN
      RAISE EXCEPTION 'Item quantity must be between 1 and 100.';
    END IF;

    v_qty := v_qty + COALESCE((v_qty_map->>v_raw_product_id)::integer, 0);
    IF v_qty > 100 THEN
      RAISE EXCEPTION 'Total quantity for a single product cannot exceed 100.';
    END IF;

    v_qty_map := jsonb_set(v_qty_map, ARRAY[v_raw_product_id], to_jsonb(v_qty), true);
  END LOOP;

  -- Re-fetch authoritative product records and compute totals transactionally
  FOR v_raw_product_id, v_item IN SELECT key, value FROM jsonb_each(v_qty_map)
  LOOP
    v_product_id := v_raw_product_id::uuid;
    v_qty := (v_item #>> '{}')::integer;

    SELECT id, name, slug, price, images, is_active, is_available, stock_status
    INTO v_product
    FROM public.products
    WHERE id = v_product_id;

    IF NOT FOUND OR NOT v_product.is_active OR NOT v_product.is_available OR v_product.stock_status = 'out_of_stock' THEN
      RAISE EXCEPTION 'One or more products in your cart are no longer available. Please review your cart.';
    END IF;

    v_subtotal := v_subtotal + (v_product.price * v_qty);
    v_line_items := v_line_items || jsonb_build_object(
      'product_id', v_product.id,
      'name', v_product.name,
      'slug', v_product.slug,
      'image_url', CASE
        WHEN jsonb_typeof(v_product.images) = 'array' AND jsonb_array_length(v_product.images) > 0
        THEN v_product.images->>0
        ELSE NULL
      END,
      'unit_price', v_product.price,
      'quantity', v_qty,
      'line_total', v_product.price * v_qty
    );
  END LOOP;

  -- Apply optional configured delivery charges from site_settings ('delivery_info')
  SELECT ss.value INTO v_delivery_cfg
  FROM public.site_settings ss
  WHERE ss.setting_key = 'delivery_info'
  LIMIT 1;

  IF v_delivery_cfg IS NOT NULL THEN
    IF jsonb_typeof(v_delivery_cfg->'city_charges') = 'object' THEN
      v_city_fee_text := v_delivery_cfg->'city_charges'->>lower(v_city);
      IF v_city_fee_text IS NOT NULL AND v_city_fee_text ~ '^[0-9]+(\.[0-9]{1,2})?$' THEN
        v_delivery_fee := v_city_fee_text::numeric(12, 2);
      END IF;
    END IF;

    IF v_delivery_fee = 0 THEN
      v_default_fee_text := v_delivery_cfg->>'default_delivery_charge';
      IF v_default_fee_text IS NOT NULL AND v_default_fee_text ~ '^[0-9]+(\.[0-9]{1,2})?$' THEN
        v_delivery_fee := v_default_fee_text::numeric(12, 2);
      END IF;
    END IF;
  END IF;

  v_total := v_subtotal + v_delivery_fee;

  -- Generate unique, readable, concurrency-safe order reference
  v_reference := 'BF-' || to_char(now(), 'YYYY') || '-' ||
                 lpad(nextval('public.order_reference_seq')::text, 6, '0');

  INSERT INTO public.orders (
    order_reference,
    customer_name,
    customer_phone,
    whatsapp_number,
    delivery_city,
    delivery_address,
    delivery_instructions,
    card_message,
    payment_method,
    order_status,
    subtotal,
    delivery_charges,
    total_amount,
    items
  ) VALUES (
    v_reference,
    v_name,
    v_phone,
    v_whatsapp,
    v_city,
    v_address,
    v_instructions,
    v_instructions,
    p_payment_method,
    'pending_confirmation',
    v_subtotal,
    v_delivery_fee,
    v_total,
    v_line_items
  )
  RETURNING orders.created_at INTO v_created_at;

  RETURN QUERY SELECT
    v_reference,
    'pending_confirmation'::text,
    v_subtotal,
    v_delivery_fee,
    v_total,
    v_line_items,
    v_created_at;
END;
$$;

REVOKE ALL ON FUNCTION public.submit_order(TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, JSONB) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.submit_order(TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, JSONB) TO anon, authenticated;

-- Ensure receipt WhatsApp default is populated on existing rows only if currently empty
UPDATE public.payment_settings
SET receipt_whatsapp_number = '923061065700'
WHERE receipt_whatsapp_number IS NULL OR trim(receipt_whatsapp_number) = '';
