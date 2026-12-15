-- 146-lui.sql — lùi migration 146 (DA14b bac-b1-chi-khu-cap-phuong): trả offer_core_complete về thân 056 nguyên văn (IMMUTABLE,
-- vế phường `p_area_id <> ''`) và offer_data_level về IMMUTABLE. Chạy một khối: psql -v ON_ERROR_STOP=1 -1 < 146-lui.sql.
CREATE OR REPLACE FUNCTION offer_core_complete(p_kind text, p_property_type text, p_price_vnd numeric, p_area_m2 numeric,
                                               p_area_id text)
RETURNS boolean LANGUAGE sql IMMUTABLE AS $$
  SELECT coalesce(p_kind <> '', false) AND coalesce(p_property_type <> 'unknown', false)
     AND coalesce(p_price_vnd > 0, false) AND coalesce(p_area_m2 > 0, false) AND coalesce(p_area_id <> '', false)
$$;

ALTER FUNCTION offer_data_level(text, text, numeric, numeric, text, boolean) IMMUTABLE;
