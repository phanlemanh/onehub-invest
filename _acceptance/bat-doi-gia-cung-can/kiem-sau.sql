-- GT17 bat-doi-gia-cung-can: kiểm trước khi áp và sau mỗi chặng trên DB máy thu. Chỉ đọc; chạy được cả khi chưa áp 176.
--   psql … -v tu="'<giờ bắt đầu buổi áp, ISO có múi giờ>'" < kiem-sau.sql
-- Dòng BATBIEN phải bằng 0 ở mọi chặng: khác 0 là lùi chặng ấy. Dòng SO là số trôi: so với số chạy thử, lệch quá 2% thì dừng và báo.
-- Mọi câu đọc cùng một ảnh chụp. Đang có lượt nạp hay lệnh công tắc giữ khoá thì dừng với lỗi: số lúc ấy không dùng được.
BEGIN TRANSACTION ISOLATION LEVEL REPEATABLE READ READ ONLY;
DO $$ BEGIN
  IF NOT pg_try_advisory_xact_lock(hashtext('gom-tin:cong-tac')) THEN RAISE EXCEPTION 'DANGNAP: có lượt nạp S03 đang chạy, chờ xong rồi kiểm lại'; END IF;
END $$;
SELECT 'TRANGTHAI hai_tang=' || coalesce((SELECT detail->>'bat' FROM ops_audit WHERE action = 'gom-tin:hai-tang' ORDER BY id DESC LIMIT 1), 'chưa có dòng')
    || ' doi_gia=' || coalesce((SELECT detail->>'bat' FROM ops_audit WHERE action = 'gom-tin:doi-gia' ORDER BY id DESC LIMIT 1), 'chưa có dòng')
    || ' cot_176=' || (SELECT count(*) FROM information_schema.columns WHERE table_schema = 'public'
         AND ((table_name = 'sale_offer_records' AND column_name IN ('original_list_price', 'previous_list_price', 'price_change_timestamp'))
           OR (table_name = 'history_transactional' AND column_name = 'originating_system_history_key')));
-- Tin nghỉ trong buổi áp mà bài của nó còn nằm ở một tin sống thì đi theo đường nối phải tới một tin sống. Được nối qua nhiều bước: tin nghỉ ở chặng một nối
-- sang tin nay nghỉ ở chặng hai, tin này nối tiếp sang tin sống. UNION bỏ dòng lặp nên vòng tròn vẫn dừng.
WITH RECURSIVE nghi AS (
  SELECT offer_id, superseded_by FROM sale_offer_records r WHERE source = 'S03' AND retired_at >= :tu::timestamptz
     AND EXISTS (SELECT 1 FROM sale_offer_records s WHERE s.source = 'S03' AND s.retired_at IS NULL AND s.post_ids && r.post_ids)
), di AS (
  SELECT offer_id AS goc, superseded_by AS toi FROM nghi
  UNION SELECT di.goc, r.superseded_by FROM di JOIN sale_offer_records r ON r.offer_id = di.toi AND r.retired_at IS NOT NULL
), treo AS (
  SELECT offer_id FROM nghi EXCEPT SELECT di.goc FROM di JOIN sale_offer_records r ON r.offer_id = di.toi AND r.retired_at IS NULL
)
SELECT 'BATBIEN mat_duong_noi=' || count(*) || coalesce(' ' || (array_agg(offer_id ORDER BY offer_id))[1:5]::text, '') FROM treo;
SELECT 'BATBIEN qua_1_ty_m2=' || count(*) || coalesce(' ' || (array_agg(offer_id ORDER BY offer_id))[1:5]::text, '') FROM sale_offer_records
 WHERE source = 'S03' AND retired_at IS NULL AND price_perm2 > 1000000000 AND EXISTS (
   SELECT 1 FROM (SELECT detail FROM ops_audit WHERE action = 'gom-tin:hai-tang' ORDER BY id DESC LIMIT 1) x WHERE x.detail->>'bat' = 'true');
-- Lịch sử theo bài: mỗi dòng nối tiếp dòng trước, dòng cuối ra đúng giá đang rao, bài của dòng nằm trong tin, tín hiệu khớp dòng cuối.
WITH d AS (
  SELECT h.resource_record_key AS offer_id, h.previous_value AS cu, h.new_value AS moi, to_jsonb(h)->>'originating_system_history_key' AS bai,
         h.modification_timestamp AS gio FROM history_transactional h WHERE h.field_name = 'ListPrice' AND h.change_type = 'price_change'
), k AS (
  SELECT d.*, lag(moi) OVER w AS truoc, row_number() OVER (PARTITION BY offer_id ORDER BY gio DESC, bai DESC) AS tu_cuoi
    FROM d WHERE bai IS NOT NULL WINDOW w AS (PARTITION BY offer_id ORDER BY gio, bai)
), sai AS (
  SELECT k.offer_id FROM k JOIN sale_offer_records r ON r.offer_id = k.offer_id AND r.source = 'S03'
   WHERE r.retired_at IS NOT NULL OR NOT (k.bai = ANY (r.post_ids)) OR (k.truoc IS NOT NULL AND k.truoc <> k.cu) OR k.cu = k.moi
      OR (k.tu_cuoi = 1 AND (k.moi <> r.price_vnd::text OR k.cu IS DISTINCT FROM to_jsonb(r)->>'previous_list_price'))
  UNION
  SELECT r.offer_id FROM sale_offer_records r WHERE r.source = 'S03' AND r.retired_at IS NULL AND to_jsonb(r)->>'previous_list_price' IS NOT NULL
     AND NOT EXISTS (SELECT 1 FROM k WHERE k.offer_id = r.offer_id)
)
SELECT 'BATBIEN lich_su_lech=' || count(*) || coalesce(' ' || (array_agg(offer_id ORDER BY offer_id))[1:5]::text, '') FROM sai;
SELECT 'SO tin_s03_song=' || count(*) FROM sale_offer_records WHERE source = 'S03' AND retired_at IS NULL;
SELECT 'SO tin_tu_hai_bai=' || count(*) FROM sale_offer_records WHERE source = 'S03' AND retired_at IS NULL AND cardinality(post_ids) > 1;
SELECT 'SO can_gia_tot_s03=' || count(*) FROM sale_offer_records o JOIN offer_price_rank h USING (offer_id)
 WHERE o.source = 'S03' AND o.retired_at IS NULL AND o.kind = 'sale' AND h.nhan IS NOT NULL
   AND o.last_seen >= now() - interval '45 days' AND h.duoi_trung_vi_pct BETWEEN 5 AND 50;
SELECT 'SO tin_co_doi_gia=' || count(DISTINCT h.resource_record_key) FROM history_transactional h JOIN sale_offer_records r ON r.offer_id = h.resource_record_key AND r.source = 'S03'
 WHERE h.field_name = 'ListPrice' AND h.change_type = 'price_change' AND to_jsonb(h)->>'originating_system_history_key' IS NOT NULL;
SELECT 'SO dong_lich_su_gia=' || count(*) FROM history_transactional h JOIN sale_offer_records r ON r.offer_id = h.resource_record_key AND r.source = 'S03'
 WHERE h.field_name = 'ListPrice' AND h.change_type = 'price_change';
COMMIT;
