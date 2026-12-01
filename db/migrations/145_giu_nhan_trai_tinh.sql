-- 145_giu_nhan_trai_tinh.sql — DV5 phuong-khong-trai-du-an, vá phần chèn của 143 vào resolve_offer_fields (GS phán 30/11 sau soát
-- M5 4d1ad9fc2: không sửa 143 đã commit, thêm migration mới).
-- docs/superpowers/specs/2026-11-30-phuong-khong-trai-du-an-design.md · _acceptance/phuong-khong-trai-du-an/
-- Lỗi của 143: để bước dựng field_provenance giữ nhãn nguon du-an-trai-tinh, 143 sửa ngay trong đoạn chữ 099 chèn vào («nguon IS
-- DISTINCT FROM 'du-an' …»). Bộ test 068 (gan-sdt-s06) bóc phần chèn của 099 bằng đúng chữ trong tệp 099 → không khớp, hàm dựng
-- lại còn tham chiếu fp_area đã bóc.
-- Vá: trả đoạn chữ của 099 về nguyên văn; giữ nhãn bằng một cột riêng fp_area_tt và một vế «|| CASE …» đặt NGAY SAU phần gốc
-- coalesce(...pv.field_provenance...) — trước vế của 068 và 099, nên chữ giữa mốc offer_status của 068 và « AS field_provenance»
-- chỉ còn phần chèn của 068, 099 (bộ test 068 bóc theo đúng chữ ấy). Vế 099 trả '{}' cho nhãn du-an-trai-tinh nên không đè.
-- Trạng thái cuối: phần chèn của 099 nguyên chữ; lời gọi resolve_offer_area_trai_tinh của 143 đứng trước lời gọi 099.
-- Chưa áp 143 (không có lời gọi hàm mới) → không làm gì. Áp lại được (thấy fp_area_tt thì bỏ qua).
-- Thứ tự áp: 143 → 145; áp lại 099 hay 143 sau 145 thì phải áp lại 145. Lùi: ap-may-thu/145-lui.sql rồi 143-lui.sql.

DO $do$
DECLARE
  ham regprocedure := to_regprocedure('resolve_offer_fields(text[])');
  nhan_143 constant text := $m$->> 'nguon' IS DISTINCT FROM 'du-an' AND max(o.fp_area::text)::jsonb ->> 'nguon' IS DISTINCT FROM 'du-an-trai-tinh' THEN '{}'::jsonb$m$;
  nhan_099 constant text := $m$->> 'nguon' IS DISTINCT FROM 'du-an' THEN '{}'::jsonb$m$;
  moc_cot  constant text := $m$field_provenance -> 'area_id' AS fp_area$m$;
  moc_dau  constant text := $m$coalesce(max(pv.field_provenance::text)::jsonb, '{}'::jsonb)$m$;
  d text;
  so_lan int;
BEGIN
  IF ham IS NULL THEN
    RAISE EXCEPTION 'MOC-145: không có hàm resolve_offer_fields(text[])';
  END IF;
  d := pg_get_functiondef(ham);
  IF position('fp_area_tt' IN d) > 0 THEN
    RETURN;   -- đã áp
  END IF;
  IF position('resolve_offer_area_trai_tinh' IN d) = 0 THEN
    RAISE NOTICE '145: chưa áp 143 (không có lời gọi resolve_offer_area_trai_tinh) — bỏ qua';
    RETURN;
  END IF;
  -- 1. trả đoạn chữ của 099 về nguyên văn (143 đã sửa nó)
  d := replace(d, nhan_143, nhan_099);
  FOREACH so_lan IN ARRAY ARRAY[
      (length(d) - length(replace(d, moc_cot, ''))) / length(moc_cot),
      (length(d) - length(replace(d, moc_dau, ''))) / length(moc_dau),
      (length(d) - length(replace(d, nhan_099, ''))) / length(nhan_099)] LOOP
    IF so_lan <> 1 THEN
      RAISE EXCEPTION 'MOC-145: định nghĩa resolve_offer_fields không còn đúng một lần mỗi mốc (cột fp_area, gốc coalesce của field_provenance, nhãn du-an của 099), phải sửa tay 145';
    END IF;
  END LOOP;
  -- 2. cột riêng cho nhãn trái tỉnh, đứng sau cột của 099
  d := replace(d, moc_cot, moc_cot || $m$, field_provenance -> 'area_id' AS fp_area_tt$m$);
  -- 3. vế giữ nhãn trái tỉnh, ngay sau phần gốc (trước vế của 068, 099)
  d := replace(d, moc_dau, moc_dau || $m$
             || CASE WHEN max(o.fp_area_tt::text)::jsonb ->> 'nguon' = 'du-an-trai-tinh'
                     THEN jsonb_build_object('area_id', max(o.fp_area_tt::text)::jsonb) ELSE '{}'::jsonb END$m$);
  EXECUTE d;
END $do$;
