-- 605_kho_luot_thu.sql — NK2 thuoc-van-hanh-nguon-kho (lát B của ROADMAP §3 mục 58): đếm dòng nạp của mọi nguồn họ kho theo
-- từng (bảng nạp × snapshot) vào bảng tạm của phiên `kho_dem`, và ghi bảng khai mà không có trong DB vào `kho_bang_thieu`.
-- Bên đọc: pipeline/lib/nguon-kho.mjs (`buocNguonKho`) gom thành lần thu, tính biến động, cảnh báo, rồi ghi một dòng
-- dq_check_results `kho-luot-thu` mỗi nguồn mỗi ngày VN. Tệp này chỉ ĐỌC bảng nạp và sổ nguồn; chỉ ghi bảng tạm của phiên.
-- Không migration: bảng tạm sống trong phiên, dòng đo nằm ở dq_check_results (đã lên cloud qua FILL của sync-cloud).
-- Bảng nạp đọc theo `source_registry.stg_tables` (NK1, migration 122) — chỉ tên có thật (to_regclass) và có cột snapshot_id;
-- tên được trích bằng format('%I'), không ghép chuỗi tay. Tên không mang tiền tố lược đồ: test chạy tệp trên lược đồ tạm.

CREATE TEMP TABLE IF NOT EXISTS kho_dem (code text NOT NULL, bang text NOT NULL, snapshot_id text NOT NULL, dong bigint NOT NULL);
CREATE TEMP TABLE IF NOT EXISTS kho_bang_thieu (code text NOT NULL, bang text NOT NULL);
TRUNCATE kho_dem;
TRUNCATE kho_bang_thieu;

DO $$
DECLARE
  r record;
BEGIN
  FOR r IN
    SELECT s.code, t.bang
      FROM source_registry s
      CROSS JOIN LATERAL unnest(s.stg_tables) AS t(bang)
     WHERE s.family = 'stock'
     ORDER BY s.code, t.bang
  LOOP
    IF to_regclass(quote_ident(r.bang)) IS NULL
       OR NOT EXISTS (SELECT 1 FROM pg_attribute
                       WHERE attrelid = to_regclass(quote_ident(r.bang)) AND attname = 'snapshot_id' AND NOT attisdropped) THEN
      INSERT INTO kho_bang_thieu (code, bang) VALUES (r.code, r.bang);
    ELSE
      EXECUTE format('INSERT INTO kho_dem (code, bang, snapshot_id, dong)
                        SELECT %L, %L, snapshot_id::text, count(*) FROM %I WHERE snapshot_id IS NOT NULL GROUP BY snapshot_id', r.code, r.bang, r.bang);
    END IF;
  END LOOP;
END $$;
