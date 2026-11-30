-- 143-lui.sql — lùi DV5 (migration 143) trên DB máy thu. Chạy trong MỘT giao dịch (psql -1). Thứ tự:
--   1. tin mang nhãn du-an-trai-tinh mà cột còn bằng v của nhãn → cột về goc (G), gỡ khoá area_id;
--   2. gỡ lời gọi hàm mới khỏi resolve_offer_fields và trả bước giữ nhãn về đúng chữ của 099;
--   3. bỏ hàm resolve_offer_area_trai_tinh;
--   4. phân xử lại các tin vừa trả về G bằng luật 099/102.
-- Áp lại được: chưa áp 143 (không có hàm mới) thì bước 2–3 không làm gì.
DROP TABLE IF EXISTS pg_temp.pkt_lui;
CREATE TEMP TABLE pkt_lui AS
SELECT offer_id FROM sale_offer_records
 WHERE field_provenance -> 'area_id' ->> 'nguon' = 'du-an-trai-tinh'
   AND field_provenance -> 'area_id' ->> 'v' IS NOT DISTINCT FROM area_id;

UPDATE sale_offer_records r
   -- goc đã bị dọn khỏi areas (reassign-areas --xoa-khu-vuc-lac) → để trống thay vì vỡ khoá ngoại; bước 4 phân xử lại
   SET area_id = (SELECT a.id FROM areas a WHERE a.id = r.field_provenance -> 'area_id' ->> 'goc'),
       field_provenance = r.field_provenance - 'area_id'
  FROM pkt_lui l
 WHERE r.offer_id = l.offer_id;
-- nhãn còn sót (cột đã bị bước khác đổi) chỉ gỡ khoá, giữ cột
UPDATE sale_offer_records SET field_provenance = field_provenance - 'area_id'
 WHERE field_provenance -> 'area_id' ->> 'nguon' = 'du-an-trai-tinh';

DO $do$
DECLARE
  ham regprocedure := to_regprocedure('resolve_offer_fields(text[])');
  goi constant text := $m$n_changed := n_changed + resolve_offer_area_trai_tinh(p_offer_ids);   -- 143: khu vực trái tỉnh dự án (DV5), trước 102
  $m$;
  nhan_moi constant text := $m$->> 'nguon' IS DISTINCT FROM 'du-an' AND max(o.fp_area::text)::jsonb ->> 'nguon' IS DISTINCT FROM 'du-an-trai-tinh' THEN '{}'::jsonb$m$;
  nhan_cu constant text := $m$->> 'nguon' IS DISTINCT FROM 'du-an' THEN '{}'::jsonb$m$;
  d text;
BEGIN
  d := pg_get_functiondef(ham);
  IF position('resolve_offer_area_trai_tinh' IN d) = 0 THEN
    RETURN;   -- chưa áp 143
  END IF;
  IF position(goi IN d) = 0 OR position(nhan_moi IN d) = 0 THEN
    RAISE EXCEPTION 'LUI-143: resolve_offer_fields không còn đúng chữ 143 chèn vào — lùi tay theo README';
  END IF;
  d := replace(replace(d, goi, ''), nhan_moi, nhan_cu);
  EXECUTE d;
END $do$;

DROP FUNCTION IF EXISTS resolve_offer_area_trai_tinh(text[]);

SELECT resolve_offer_fields(array(SELECT offer_id FROM pkt_lui)) AS phan_xu_lai, (SELECT count(*) FROM pkt_lui) AS tin_tra_ve_g;
DROP TABLE pkt_lui;
