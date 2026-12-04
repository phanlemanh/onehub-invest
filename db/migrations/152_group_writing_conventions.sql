-- 152_group_writing_conventions.sql — GCQ1 quy-uoc-nhom-do-theo-nhom: quy ước viết theo nhóm S03 có phiên bản và trạng thái
-- bật theo (phiên bản × trường).
-- _acceptance/quy-uoc-nhom-do-theo-nhom/design.md §3 D1–D4 · contract AC-2, AC-6 (Mạnh duyệt 01/12) · số 152 do giám sát cấp 01/12.
-- Khoá theo card_code của thẻ địa chỉ nhóm (108) — không khoá nhóm (tầng A). Phiên bản chỉ thêm: băm đổi → dòng mới version + 1,
-- bản cũ giữ làm lịch sử; băm y nguyên → không dòng mới. Trạng thái mỗi trường (building · price · floor) gắn với ĐÚNG một phiên
-- bản: phiên bản mới chưa có dòng trạng thái nên không trường nào bật tới khi đo lại (AC-6).
-- Không đổi tin, phát biểu, nhãn hay thẻ địa chỉ. KHÔNG sync cloud: chỉ máy thu. Áp lại được.
-- Lùi: DROP VIEW IF EXISTS v_quy_uoc_dang_bat; DROP TABLE IF EXISTS group_writing_convention_status;
--      DROP TABLE IF EXISTS group_writing_conventions; DROP FUNCTION IF EXISTS group_writing_conventions_chi_them();

CREATE TABLE IF NOT EXISTS group_writing_conventions (
  card_code    text        NOT NULL,
  version      integer     NOT NULL,
  content      jsonb       NOT NULL,
  content_hash text        NOT NULL,
  created_at   timestamptz NOT NULL DEFAULT now(),
  actor        text        NOT NULL,
  PRIMARY KEY (card_code, version),
  CONSTRAINT group_writing_conventions_version_chk CHECK (version >= 1),
  CONSTRAINT group_writing_conventions_hash_chk    CHECK (content_hash ~ '^[0-9a-f]{64}$'),
  CONSTRAINT group_writing_conventions_code_chk    CHECK (card_code ~ '^TN-[0-9]{3,}$')
);

-- Chỉ thêm: phiên bản cũ là lịch sử, không sửa, không xoá.
CREATE OR REPLACE FUNCTION group_writing_conventions_chi_them() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  RAISE EXCEPTION 'group_writing_conventions: chỉ thêm, không % (thẻ %, phiên bản %)', TG_OP, OLD.card_code, OLD.version
    USING ERRCODE = 'check_violation';
END $$;

DROP TRIGGER IF EXISTS group_writing_conventions_chi_them_trg ON group_writing_conventions;
CREATE TRIGGER group_writing_conventions_chi_them_trg BEFORE UPDATE OR DELETE ON group_writing_conventions
  FOR EACH ROW EXECUTE FUNCTION group_writing_conventions_chi_them();

CREATE TABLE IF NOT EXISTS group_writing_convention_status (
  card_code       text        NOT NULL,
  version         integer     NOT NULL,
  truong          text        NOT NULL,
  trang_thai      text        NOT NULL DEFAULT 'chua_do',
  n_doi           integer     NOT NULL DEFAULT 0,
  n_dung          integer     NOT NULL DEFAULT 0,
  can_duoi        numeric,
  lam_sai_chu_neu integer     NOT NULL DEFAULT 0,
  ly_do           text,
  do_luc          timestamptz,
  run_id          text,
  PRIMARY KEY (card_code, version, truong),
  FOREIGN KEY (card_code, version) REFERENCES group_writing_conventions (card_code, version),
  CONSTRAINT group_writing_convention_status_truong_chk CHECK (truong IN ('building', 'price', 'floor')),
  CONSTRAINT group_writing_convention_status_tt_chk
    CHECK (trang_thai IN ('chua_do', 'dat', 'duoi_nguong', 'thieu_mau'))
);

-- Quy ước đang bật: phiên bản mới nhất của mỗi thẻ, trường ở trạng thái dat. GCQ2 đọc view này khi ghi.
CREATE OR REPLACE VIEW v_quy_uoc_dang_bat AS
WITH moi_nhat AS (
  SELECT DISTINCT ON (card_code) card_code, version, content, content_hash
    FROM group_writing_conventions
   ORDER BY card_code, version DESC
)
SELECT m.card_code, m.version, s.truong, m.content, m.content_hash
  FROM moi_nhat m
  JOIN group_writing_convention_status s
    ON s.card_code = m.card_code AND s.version = m.version AND s.trang_thai = 'dat';

COMMENT ON TABLE group_writing_conventions IS
  'GCQ1: quy ước viết của nhóm S03 theo thẻ địa chỉ (bí danh toà, giá số trơn, che tầng, ngoại lệ) — mỗi băm một phiên bản, chỉ thêm; chỉ máy thu';
COMMENT ON TABLE group_writing_convention_status IS
  'GCQ1: trạng thái bật của (phiên bản × trường) sau lượt chạy thử trên nhãn người; phiên bản chưa đo không có dòng = chua_do';
COMMENT ON VIEW v_quy_uoc_dang_bat IS
  'GCQ1: trường đang bật của phiên bản mới nhất mỗi thẻ (trạng thái dat)';
