-- 145-lui.sql — lùi 145 (vá phần chèn của 143) trên DB máy thu, chạy TRƯỚC 143-lui.sql (thứ tự lùi ngược thứ tự áp). Trả
-- resolve_offer_fields về đúng trạng thái sau 143: bỏ cột fp_area_tt và vế giữ nhãn của 145, đặt lại đoạn chữ nhãn mà 143 đã sửa
-- (143-lui.sql đòi đúng đoạn ấy). Chưa áp 145 (không có fp_area_tt) thì không làm gì. Không đổi dòng dữ liệu nào.
DO $do$
DECLARE
  ham regprocedure := to_regprocedure('resolve_offer_fields(text[])');
  cot_145  constant text := $m$, field_provenance -> 'area_id' AS fp_area_tt$m$;
  moc_dau  constant text := $m$coalesce(max(pv.field_provenance::text)::jsonb, '{}'::jsonb)$m$;
  ve_145   constant text := $m$
             || CASE WHEN max(o.fp_area_tt::text)::jsonb ->> 'nguon' = 'du-an-trai-tinh'
                     THEN jsonb_build_object('area_id', max(o.fp_area_tt::text)::jsonb) ELSE '{}'::jsonb END$m$;
  nhan_099 constant text := $m$->> 'nguon' IS DISTINCT FROM 'du-an' THEN '{}'::jsonb$m$;
  nhan_143 constant text := $m$->> 'nguon' IS DISTINCT FROM 'du-an' AND max(o.fp_area::text)::jsonb ->> 'nguon' IS DISTINCT FROM 'du-an-trai-tinh' THEN '{}'::jsonb$m$;
  d text;
BEGIN
  d := pg_get_functiondef(ham);
  IF position('fp_area_tt' IN d) = 0 THEN
    RETURN;   -- chưa áp 145
  END IF;
  IF position(cot_145 IN d) = 0 OR position(moc_dau || ve_145 IN d) = 0 OR position(nhan_099 IN d) = 0 THEN
    RAISE EXCEPTION 'LUI-145: resolve_offer_fields không còn đúng chữ 145 chèn vào — lùi tay theo README';
  END IF;
  d := replace(replace(replace(d, cot_145, ''), moc_dau || ve_145, moc_dau), nhan_099, nhan_143);
  EXECUTE d;
END $do$;
