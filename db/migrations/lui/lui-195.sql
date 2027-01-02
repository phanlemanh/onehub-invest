-- lui-195.sql — lùi 195_lo_bo_sung_tin.sql (NB5 chap-thuan-lo-bo-sung-tin): bỏ ba bảng của lô và năm hàm. Tin, căn, đề xuất, thẻ không đổi.
-- MẤT: kết quả hai lần đọc đã nạp (nạp lại được từ tệp của lượt đọc) và ảnh chụp để rút lô. Sao lưu trước khi chạy.
-- Dừng, không đổi gì, khi còn lô đang chờ hay đã chấp thuận mà chưa rút: bỏ bảng rồi thì không rút được nữa. Chạy lại được.

BEGIN;

DO $$
DECLARE n bigint := 0;
BEGIN
  IF to_regclass('enrichment_batches') IS NULL THEN RETURN; END IF;
  LOCK TABLE enrichment_batches, enrichment_batch_rows IN ACCESS EXCLUSIVE MODE;
  SELECT count(*) INTO n FROM enrichment_batches WHERE status IN ('pending', 'approved');
  IF n > 0 THEN RAISE EXCEPTION 'lui-195: còn % lô chờ hay đã chấp thuận — trả hay rút trước khi lùi', n; END IF;
END $$;

DROP FUNCTION IF EXISTS withdraw_enrichment_batch(text, text, text, text);
DROP FUNCTION IF EXISTS approve_enrichment_batch(text, text);
DROP FUNCTION IF EXISTS enrichment_batch_shared_offers(text[]);
DROP FUNCTION IF EXISTS enrichment_batch_refresh_card(bigint);
DROP FUNCTION IF EXISTS enrichment_batch_eligibility(text);
DROP TABLE IF EXISTS enrichment_batch_rows;
DROP TABLE IF EXISTS enrichment_batches;
DROP TABLE IF EXISTS enrichment_shadow_reads;

COMMIT;
