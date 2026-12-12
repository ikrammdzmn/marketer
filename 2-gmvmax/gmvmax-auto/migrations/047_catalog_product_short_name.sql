-- 047_catalog_product_short_name.sql — short product label for dense UI.
-- Used by the Seller Creative product picker / dots / detail rows instead of
-- the 200+ char TikTok product name. Fallback chain in the app:
-- short_name -> catalog name -> TikTok product_name -> product id.
-- Owner runs dev + prod. Never edit after apply; next = 048+.

ALTER TABLE creative.catalog_products
  ADD COLUMN IF NOT EXISTS short_name TEXT NOT NULL DEFAULT '';
