-- Lùi: DROP VIEW IF EXISTS party_aliases;   (tệp lùi: db/migrations/lui/177_party_aliases.sql)
-- 177_party_aliases.sql — NG5 danh bạ Người lên cloud (danh-ba-nguoi-len-cloud): view bí danh của Người trên máy thu.
-- Thiết kế: docs/superpowers/specs/2026-12-05-danh-ba-nguoi-len-cloud-design.md · hồ sơ _acceptance/danh-ba-nguoi-len-cloud/
--
-- registry_aliases là khung bí danh chung của mọi danh bạ (người · toà · trục · căn · nút dự án), lại giữ cả SĐT băm đời cũ.
-- sync-cloud chép view này thay cho bảng: chỉ bí danh của Người (`pty_…`), chỉ ba loại `ten`, `tai_khoan_nguon`, `sdt`;
-- `sdt_bam` (đã nghỉ từ SD3) và bí danh vật thể ở lại máy thu (Hỏi-1). Gồm cả dòng đã nghỉ (`retired_at`) để hồ sơ đọc lịch sử.
--
-- View KHÔNG lọc mã tài khoản S03 (Hỏi-8 lối c, Mạnh chốt 19/12): /ops/people trên máy thu đọc view này và cần dòng ấy.
-- Dòng `tai_khoan_nguon` của S03 bị giữ ở bước sync (LOCAL_ONLY_ROWS của pipeline/sync-cloud.mjs) và bộ soát cloud.
--
-- Không ghi dòng nào vào bảng có sẵn. Áp lại được (CREATE OR REPLACE VIEW, cột giữ nguyên thứ tự).

CREATE OR REPLACE VIEW party_aliases AS
SELECT id, object_key, kind, value, source, first_seen, retired_at
  FROM registry_aliases
 WHERE object_key LIKE 'pty\_%'
   AND kind IN ('ten', 'tai_khoan_nguon', 'sdt');

COMMENT ON VIEW party_aliases IS
  'NG5: bí danh của Người (pty_) loại ten, tai_khoan_nguon, sdt — kể cả dòng nghỉ. Mã tài khoản S03 lọc ở sync-cloud, không ở view.';
