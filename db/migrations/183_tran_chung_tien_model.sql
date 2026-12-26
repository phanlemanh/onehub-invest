-- 183_tran_chung_tien_model.sql — HT87 trần chung tiền model và PL31b giá model Gateway (hồ sơ _acceptance/tran-chung-tien-model,
-- Mạnh duyệt phạm vi 23/12, kế hoạch 24/12). Thiết kế: docs/superpowers/specs/2026-12-23-tran-chung-tien-model-design.md.
-- Bảng vận hành, ngoài RESO.
--
--   ai_spend         — sổ tiền model: mỗi lần GỬI một dòng, ghi TRƯỚC khi gửi với mức cao nhất (giu_usd), sau đó thay bằng tiền thật
--                      (chi_usd). Tiền của một dòng là coalesce(chi_usd, giu_usd), nên lời chưa chốt vẫn tính vào trần. Lời bị từ
--                      chối cũng có dòng (tu-choi, 0 USD) để bộ cảnh báo biết nhóm nào đã dừng. Luật ở agent/src/runtime/tran-chung.ts.
--   ai_model_prices  — đổi đơn vị sang USD trên một triệu token, thêm bậc giá khi lời nhắc quá nguong_token.
--
-- Nạp lại: tiền của tháng hiện tại (giờ Việt Nam) tính từ ai_calls, chỉ khi ai_spend trống hoàn toàn, để trần tháng không đếm từ 0. Lời
-- lỗi không có token tính 0. Model không có giá thì bỏ qua và in cảnh báo.
-- KHÔNG sync cloud: hai bảng chỉ ở máy thu; cloud nhận số tổng trong khối aiCalls của push-ops-facts.
-- Áp lại được. Lùi: db/migrations/lui/lui-183.sql (mất sổ tiền từ lúc áp: sao lưu ai_spend trước).

BEGIN;

CREATE TABLE IF NOT EXISTS ai_spend (
  id        bigserial PRIMARY KEY,
  luc       timestamptz NOT NULL,
  ngay      date NOT NULL GENERATED ALWAYS AS ((luc AT TIME ZONE 'Asia/Ho_Chi_Minh')::date) STORED,
  viec      text NOT NULL,
  nhom      text NOT NULL CHECK (nhom IN ('doc_lan_mot', 'viec_khac', 'doc_lan_hai')),
  model     text NOT NULL,
  trang_thai text NOT NULL CHECK (trang_thai IN ('giu', 'chot', 'tu-choi', 'nap-lai')),
  ky        text CHECK (ky IN ('ngay', 'thang')),
  giu_usd   numeric NOT NULL CHECK (giu_usd >= 0),
  chi_usd   numeric CHECK (chi_usd >= 0),
  cach_tinh text CHECK (cach_tinh IN ('nha-cung-cap', 'token', 'loi-http', 'chua-gui', 'muc-giu', 'nap-lai')),
  chot_luc  timestamptz,
  CONSTRAINT ai_spend_giu CHECK (trang_thai <> 'giu' OR chi_usd IS NULL),
  CONSTRAINT ai_spend_da_chot CHECK (trang_thai NOT IN ('chot', 'nap-lai') OR (chi_usd IS NOT NULL AND cach_tinh IS NOT NULL)),
  CONSTRAINT ai_spend_tu_choi CHECK ((trang_thai = 'tu-choi') = (ky IS NOT NULL) AND (trang_thai <> 'tu-choi' OR (giu_usd = 0 AND chi_usd = 0)))
);

-- Phép cộng của trần chạy trước mỗi lời gọi: đọc trọn từ chỉ mục, không chạm bảng.
CREATE INDEX IF NOT EXISTS ai_spend_ngay_idx ON ai_spend (ngay) INCLUDE (nhom, trang_thai, ky, giu_usd, chi_usd);

COMMENT ON TABLE ai_spend IS
  'HT87: sổ tiền model — một dòng mỗi lần gửi, giữ chỗ trước rồi chốt tiền thật (USD). Chỉ ở máy thu.';

ALTER TABLE ai_model_prices DROP CONSTRAINT IF EXISTS ai_model_prices_don_vi_check;
ALTER TABLE ai_model_prices ADD COLUMN IF NOT EXISTS nguong_token integer CHECK (nguong_token > 0);
ALTER TABLE ai_model_prices ADD COLUMN IF NOT EXISTS gia_vao_tren numeric CHECK (gia_vao_tren >= 0);
ALTER TABLE ai_model_prices ADD COLUMN IF NOT EXISTS gia_ra_tren numeric CHECK (gia_ra_tren >= 0);
ALTER TABLE ai_model_prices ALTER COLUMN don_vi SET DEFAULT 'USD/1M token';
-- Chỉ đổi đơn vị của dòng giá 0; dòng giá đồng khác 0 thì CHECK dưới đây đỏ, không đổi mù.
UPDATE ai_model_prices SET don_vi = 'USD/1M token' WHERE don_vi = 'VND/1M token' AND gia_vao = 0 AND gia_ra = 0;
ALTER TABLE ai_model_prices ADD CONSTRAINT ai_model_prices_don_vi_check CHECK (don_vi = 'USD/1M token');
ALTER TABLE ai_model_prices DROP CONSTRAINT IF EXISTS ai_model_prices_bac;
ALTER TABLE ai_model_prices ADD CONSTRAINT ai_model_prices_bac CHECK (num_nulls(nguong_token, gia_vao_tren, gia_ra_tren) IN (0, 3));

COMMENT ON TABLE ai_model_prices IS
  'HT87, PL31b: đơn giá model (USD / triệu token; trên nguong_token token vào thì dùng giá _tren). Model local giá 0; model không có dòng → không gọi.';

-- Mỗi model một giá, mọi cách viết khoá đang có trong ai_calls.model. Giá đối chiếu 23/12 với trang giá Anthropic và danh mục Gateway.
INSERT INTO ai_model_prices (model, gia_vao, gia_ra, nguong_token, gia_vao_tren, gia_ra_tren, ghi_chu) VALUES
  ('anthropic:claude-haiku-5-5',                 0.1,  0.5, 100000, 0.5, 2.5, 'HT87: Haiku 5.5, API Anthropic thẳng'),
  ('claude-haiku-5-5',                           0.1,  0.5, 100000, 0.5, 2.5, 'HT87: Haiku 5.5, API Anthropic thẳng'),
  ('gateway:anthropic/claude-haiku-5.5',         0.1,  0.5, 100000, 0.5, 2.5, 'HT87: Haiku 5.5 qua Vercel AI Gateway'),
  ('anthropic/claude-haiku-5.5',                 0.1,  0.5, 100000, 0.5, 2.5, 'HT87: Haiku 5.5 qua Vercel AI Gateway'),
  ('gateway:zai/glm-5.3-flash',                  0.15, 0.5, NULL, NULL, NULL, 'HT87: GLM-5.3 Flash qua Vercel AI Gateway'),
  ('zai/glm-5.3-flash',                          0.15, 0.5, NULL, NULL, NULL, 'HT87: GLM-5.3 Flash qua Vercel AI Gateway'),
  ('gateway:deepseek/deepseek-v4.1-flash-1017',  0.3,  1.2, NULL, NULL, NULL, 'HT87: DeepSeek V4.1 Flash qua Vercel AI Gateway'),
  ('deepseek/deepseek-v4.1-flash-1017',          0.3,  1.2, NULL, NULL, NULL, 'HT87: DeepSeek V4.1 Flash qua Vercel AI Gateway'),
  ('mtplx:qwen3.8-27b-local',                    0,    0,   NULL, NULL, NULL, 'HT87: Qwen 27B chạy tại máy, không tốn tiền theo token')
ON CONFLICT (model) DO NOTHING;

-- Nạp lại tiền tháng hiện tại. Giá tính theo từng lời rồi mới gom, để đúng bậc nguong_token.
INSERT INTO ai_spend (luc, viec, nhom, model, trang_thai, giu_usd, chi_usd, cach_tinh, chot_luc)
SELECT max(c.at), c.viec, CASE WHEN c.viec = 'doc-gop-s03' THEN 'doc_lan_mot' ELSE 'viec_khac' END, c.model, 'nap-lai', 0,
       sum(CASE WHEN c.input_tokens > p.nguong_token
                THEN coalesce(c.input_tokens, 0) * p.gia_vao_tren + coalesce(c.output_tokens, 0) * p.gia_ra_tren
                ELSE coalesce(c.input_tokens, 0) * p.gia_vao + coalesce(c.output_tokens, 0) * p.gia_ra END) / 1000000.0,
       'nap-lai', now()
FROM ai_calls c JOIN ai_model_prices p ON p.model = c.model
WHERE c.at >= date_trunc('month', now() AT TIME ZONE 'Asia/Ho_Chi_Minh') AT TIME ZONE 'Asia/Ho_Chi_Minh'
  AND NOT EXISTS (SELECT 1 FROM ai_spend)
GROUP BY (c.at AT TIME ZONE 'Asia/Ho_Chi_Minh')::date, c.viec, c.model;

DO $$
DECLARE n bigint;
BEGIN
  SELECT count(*) INTO n FROM ai_calls c LEFT JOIN ai_model_prices p ON p.model = c.model
   WHERE p.model IS NULL AND c.at >= date_trunc('month', now() AT TIME ZONE 'Asia/Ho_Chi_Minh') AT TIME ZONE 'Asia/Ho_Chi_Minh';
  IF n > 0 THEN RAISE WARNING '183: % lời gọi tháng này dùng model chưa có giá, không nạp vào ai_spend', n; END IF;
END $$;

COMMIT;
