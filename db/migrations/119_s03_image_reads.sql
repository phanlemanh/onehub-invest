-- 119_s03_image_reads.sql — GT9 bai-anh-thanh-tin-s03: công tắc và sổ dấu vết cho tin S03 đọc từ bài chỉ có ảnh.
-- Thiết kế: docs/superpowers/specs/2026-11-19-bai-anh-thanh-tin-s03-design.md; luật 7 mở cho đúng đường này ở ADR-0018.
-- Chỉ ở máy thu: hai bảng và view KHÔNG nằm trong danh sách đồng bộ cloud. Sổ không mang chữ bài, tên hay SĐT.
-- Công tắc có sẵn một dòng TẮT; bật là bước áp riêng trong _acceptance/bai-anh-thanh-tin-s03/ap-may-thu.md.
-- Lùi: tắt công tắc, chạy một lượt transform S03 (đối soát cho nghỉ tin chỉ gồm bài ảnh), rồi
--   DROP VIEW IF EXISTS s03_image_offer_ids; DROP TABLE IF EXISTS s03_image_post_reads; DROP TABLE IF EXISTS s03_image_read_switch;
-- Idempotent.

CREATE TABLE IF NOT EXISTS s03_image_read_switch (
  id          boolean PRIMARY KEY DEFAULT true CHECK (id),
  enabled     boolean NOT NULL DEFAULT false,
  from_date   date,
  changed_by  text,
  changed_at  timestamptz NOT NULL DEFAULT now()
);
COMMENT ON TABLE s03_image_read_switch IS 'GT9: công tắc một dòng cho bước bài ảnh S03 thành tin; from_date tính theo ngày Việt Nam.';

INSERT INTO s03_image_read_switch (id, enabled) VALUES (true, false) ON CONFLICT (id) DO NOTHING;

CREATE TABLE IF NOT EXISTS s03_image_post_reads (
  post_id         text PRIMARY KEY,
  label_id        bigint NOT NULL,
  label_post_id   text NOT NULL,
  model           text NOT NULL,
  prompt_version  text NOT NULL,
  file_sha256     text[] NOT NULL,
  rule_version    text NOT NULL,
  outcome         text NOT NULL CHECK (outcome IN ('accepted', 'rejected')),
  reason          text,
  read_at         timestamptz NOT NULL DEFAULT now()
);
COMMENT ON TABLE s03_image_post_reads IS 'GT9: sổ dấu vết, một dòng mỗi bài ảnh S03 đã xét — nhãn, model, lời nhắc, băm tệp, phiên bản luật, kết quả, lý do.';

CREATE INDEX IF NOT EXISTS s03_image_post_reads_accepted_idx ON s03_image_post_reads (post_id) WHERE outcome = 'accepted';

-- Tin S03 sống mà mọi bài của nó là bài ảnh đã nhận: tin đọc từ ảnh. sync-cloud dùng view này để giữ dòng ở máy thu.
CREATE OR REPLACE VIEW s03_image_offer_ids AS
SELECT o.offer_id
  FROM sale_offers o
 WHERE o.source = 'S03'
   AND cardinality(o.post_ids) > 0
   AND NOT EXISTS (
         SELECT 1 FROM unnest(o.post_ids) AS p(post_id)
          WHERE NOT EXISTS (SELECT 1 FROM s03_image_post_reads r WHERE r.post_id = p.post_id AND r.outcome = 'accepted'));
COMMENT ON VIEW s03_image_offer_ids IS 'GT9: tin S03 sống chỉ gồm bài ảnh đã nhận — không rời máy thu.';
