CREATE TABLE IF NOT EXISTS public.product_style_assets (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

  product_id UUID NOT NULL
    REFERENCES public.products(id)
    ON DELETE CASCADE,

  model_type TEXT NOT NULL
    CHECK (model_type IN ('male', 'female')),

  image_url TEXT NOT NULL,

  category TEXT NOT NULL
    CHECK (category IN ('tops', 'bottoms', 'shoes', 'accessories')),

  default_x NUMERIC NOT NULL DEFAULT 50,
  default_y NUMERIC NOT NULL DEFAULT 50,
  default_width NUMERIC NOT NULL DEFAULT 40,
  default_height NUMERIC NOT NULL DEFAULT 30,
  default_rotation NUMERIC NOT NULL DEFAULT 0,

  enabled BOOLEAN NOT NULL DEFAULT TRUE,

  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

  UNIQUE (product_id, model_type)
);

CREATE INDEX IF NOT EXISTS
  product_style_assets_product_id_idx
ON public.product_style_assets(product_id);

ALTER TABLE public.product_style_assets
ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Admins can manage style assets"
ON public.product_style_assets
FOR ALL
TO authenticated
USING (public.is_admin())
WITH CHECK (public.is_admin());

CREATE POLICY "Public can view enabled style assets"
ON public.product_style_assets
FOR SELECT
TO anon, authenticated
USING (
  enabled = TRUE
  AND EXISTS (
    SELECT 1
    FROM public.products p
    WHERE p.id = product_style_assets.product_id
      AND public.product_visible(p.id)
  )
);
