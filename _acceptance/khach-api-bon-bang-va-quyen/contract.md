---
schema_version: 1
feature: Lược đồ có bốn bảng khách API (api_clients, api_agreements, api_keys, api_usage_daily) qua migration 141, và role onehub_data_api chỉ đọc ba bảng khách, chỉ ghi bảng lượt dùng; lược đồ mẫu data-api có bốn bảng rỗng (PB13)
slug: khach-api-bon-bang-va-quyen
owner: phanlemanh@gmail.com
risk_tier: T3
surfaces: [api]
status: signed-off
design_doc: docs/superpowers/specs/2026-11-29-khach-api-bon-bang-va-quyen-design.md
approved_by: Mạnh
approved_at: 2026-11-30
---

# Acceptance Contract: khach-api-bon-bang-va-quyen

## Context

Hàng PB13 của lộ trình (đợt quản lý khách API, ROADMAP §3 mục 65 câu 1–8; AGENTS.md luật 6, lời 28/11 06:00Z «tài khoản khách API
không thuộc tầng A»). Hôm nay khoá nằm trong `DATA_API_KEYS`, không tên khách, lớp, hạn mức, thu hồi hay đo dùng. Hàng này chỉ
dựng lược đồ (migration 141 do GS giữ chỗ) và quyền role trên DB máy thu và DB thử; PB14 (kiểm khoá), PB15 (hạn mức), PB16 (trang
Ops) viết S1 song song dựa trên tên bảng, cột, role khai ở design §2. **Áp lên Supabase (DDL và quyền role trên cloud), triển
khai, cấp khoá thật: cần lời riêng của Mạnh, không thuộc hàng.** Phương án: design §2.

## Criteria

- AC-1: Given DB thử dựng từ migration của kho cộng `141_khach_api.sql` (`db/db-thu.sh`), When đọc `information_schema.columns` của
  bốn bảng, Then đúng 33 cột theo bảng viết trước trong test (tên, kiểu, nullable, default có hay không — design §2): `api_clients`
  9, `api_agreements` 10, `api_keys` 9, `api_usage_daily` 5; không cột nào ngoài bảng (không cột giữ khoá thô); số ô assert = 33.
- AC-2: Given cùng DB, When chèn trong một giao dịch rồi ROLLBACK từng dòng hỏng của ma trận viết trước — `kind` lạ · `status` lạ ·
  `org_name` rỗng · `layers` rỗng · `layers` có `L4` · `layers` trùng · `daily_call_quota` 0 · `daily_contact_quota` âm ·
  `valid_to` ≤ `valid_from` · thoả thuận hiệu lực thứ hai cho cùng khách · `key_hash` không phải 64 hex · `key_hash` trùng ·
  `revoked_at` có mà `revoked_by` trống · `calls` âm · dòng lượt dùng trùng `(key_id, day)` · khoá trỏ khách không có — Then mỗi
  dòng bị từ chối với đúng tên ràng buộc hay mã lỗi viết trước (16 ô); đối chứng: một bộ dòng hợp lệ đủ bốn bảng chèn được.
- AC-3: Given cùng DB, When soát `has_table_privilege('onehub_data_api', …)` trên bốn bảng × {SELECT, INSERT, UPDATE, DELETE,
  TRUNCATE} và trên mọi bảng khác của `public`, rồi `SET ROLE onehub_data_api` gọi thật, Then ma trận quyền đúng bảng viết trước
  (20 ô: SELECT cả bốn; INSERT, UPDATE chỉ `api_usage_daily`; DELETE, TRUNCATE không bảng nào), không bảng nào khác có INSERT,
  UPDATE, DELETE hay TRUNCATE; gọi thật: đọc thấy dòng cấy của ba bảng khách (policy RLS cho role có hiệu lực), `INSERT … ON CONFLICT
  (key_id, day) DO UPDATE SET calls = api_usage_daily.calls + 1` chạy hai lần ra `calls = 2`, `UPDATE api_keys` và `DELETE FROM
  api_usage_daily` bị từ chối «permission denied»; role là `NOLOGIN`.
- AC-4: Given cùng DB, When đọc `pg_class.relrowsecurity` và `pg_policies`, và — trong MỘT giao dịch rồi ROLLBACK (role tạo trong
  giao dịch không để lại gì trên cụm :5433) — tạo role `anon`, `authenticated`, đặt `ALTER DEFAULT PRIVILEGES … GRANT ALL ON TABLES
  TO anon, authenticated` như Supabase, kiểm đối chứng dương (một bảng thử tạo sau đó cho `anon` quyền SELECT), rồi áp lại 141,
  Then bốn bảng bật RLS, policy chỉ trao cho `onehub_data_api` (không policy nào cho role khác); trong giao dịch có `anon`: `anon`,
  `authenticated` không còn quyền nào trên bốn bảng; ngoài giao dịch (không `anon`) migration không lỗi.
- AC-5: Given cây sau hàng, When (a) áp 141 hai lần (`db/check-idempotent-tam.sh`), (b) dựng DB rỗng từ `data-api/db/schema.sql` +
  `seed.sql`, Then (a) lần hai không lỗi và không đổi lược đồ; (b) lược đồ mẫu có đủ bốn bảng với cùng cột, kiểu (33 cột) VÀ cùng tập
  ràng buộc, chỉ mục như migration — so `(bảng, contype, pg_get_constraintdef)` của `pg_constraint` và `pg_get_indexdef` giữa DB thử
  của AC-1 và DB mẫu, tập bằng nhau theo danh sách viết trước (gồm PK `(key_id, day)`, `key_hash` UNIQUE, chỉ mục duy nhất từng phần
  của thoả thuận); bốn bảng rỗng; probe của PB8 (gọi mọi đường khai trong `/openapi.json` trên DB mẫu) vẫn 0 đường trả 500; mọi
  test data-api xanh.
- AC-6: Given bản chép ở thư mục tạm (không ghi cây nguồn), When chạy cùng phép đo ở tám ô — (goc) không đổi; (bo-check) bỏ
  CHECK `key_hash`; (cap-delete) cấp DELETE `api_usage_daily` cho role; (thieu-mau) bỏ bảng `api_keys` khỏi lược đồ mẫu; (mau-bo-pk)
  bỏ PK `(key_id, day)` khỏi lược đồ mẫu; (bo-policy) bỏ policy SELECT của `api_keys`; (bo-revoke) bỏ khối REVOKE anon/authenticated;
  (khoa-tho) thêm cột `key_raw text` vào `api_keys` — Then goc xanh; bo-check: AC-2 đỏ «PB13 ràng buộc không chặn:
  key_hash-khong-hex»; cap-delete: AC-3 đỏ «PB13 quyền sai: api_usage_daily DELETE»; thieu-mau: AC-5 đỏ «PB13 lược đồ mẫu thiếu
  bảng: api_keys»; mau-bo-pk: AC-5 đỏ «PB13 lược đồ mẫu lệch ràng buộc: api_usage_daily.api_usage_daily_pkey»; bo-policy: AC-3 đỏ
  «PB13 role đọc 0 dòng: api_keys» và AC-4 đỏ «PB13 thiếu policy: api_keys»; bo-revoke: AC-4 đỏ «PB13 anon có quyền: api_keys»;
  khoa-tho: AC-1 đỏ «PB13 cột ngoài bảng: api_keys.key_raw».
- AC-7: Given cây sau hàng, When soát, Then (a) mọi tệp đổi nằm trong `db/migrations/141_khach_api.sql`,
  `db/migrations/lui/lui-141.sql`, `data-api/db/**`, `scripts/data-api-ten-nguon.test.mjs` (chỉ mốc đối tượng của PB21: bốn dòng
  `BASE TABLE api_*`, số phần tử 41 → 45), `_acceptance/khach-api-bon-bang-va-quyen/**`, khoá `executors.*.pb13*` của
  `_acceptance/config.yaml`, `PRODUCT-MAP.md`, `LO-TRINH.html`, design doc; (b) không tệp nào của `pipeline/sync-cloud*`,
  `supabase/` đổi, và không probe hay test nào của hàng gọi Supabase (`SUPABASE_`, `api.supabase.com`, `.supabase.co`); (c) đầu
  `141_khach_api.sql` ghi số 141, mục đích, lời «Áp cloud cần lời riêng của Mạnh» và cách lùi trỏ `lui/lui-141.sql`; (d) lùi chạy
  được trên DB thử: sau `lui-141.sql` database ấy không còn bảng, policy hay quyền nào của hàng; `DROP ROLE onehub_data_api` chỉ
  chạy khi role không còn quyền ở database nào khác của cụm (còn thì lùi in một dòng «role còn dùng ở <db>», không lỗi, không xoá).

## Coverage

- Bỏ quét hình thái: không gian là 4 bảng × cột, ràng buộc, quyền liệt trọn ở design §2 và bảng phủ ca §3 (sổ: `bỏ coverage-scan`).
- Trục A — bảng × cột: 33 cột [AC-1, AC-5]
- Trục B — ràng buộc: 16 dòng hỏng + đối chứng [AC-2]
- Trục C — quyền role: 4 bảng × 5 quyền + bảng khác + gọi thật [AC-3]
- Trục D — khoá hàng và Supabase: RLS + policy · có/không `anon` (giao dịch ROLLBACK, đối chứng dương default privileges) [AC-4]
- Trục E — nơi áp: DB thử từ migration · lược đồ mẫu (cột + ràng buộc + chỉ mục) · áp hai lần · lùi [AC-5, AC-7]
- Trục F — chiều đỏ: bảy ô phá [AC-6]

## Out of scope

- Áp 141 lên Supabase (DDL, quyền role, user đăng nhập pooler) — cần lời riêng của Mạnh (mục 65 «Lời này KHÔNG phủ»).
- Quyền đọc bảng dữ liệu (areas, sale_offers, …) cho role và chuyển data-api sang đăng nhập bằng role — PB14/AH2.
- Đọc khoá trong data-api (PB14), hạn mức và 429 (PB15), trang `/ops/api-clients` (PB16), khối `listAgent` (PB18).
- Cập nhật `docs/ROADMAP.md` §2, §4 — GS làm lúc gộp.

## Notes

- Nhánh `feat/khach-api-bon-bang-va-quyen` do GS đẩy trên origin ＠ee5be6c4f (29/11); số migration 141 GS giữ chỗ.
- Known limits — chọn ở Cổng Bằng chứng 2026-11-30:
  - Ngoài-2: nhiều bộ kiểm chạy cùng lúc trên cụm DB thử dùng chung có thể đỏ oan và để sót role kỹ thuật `onehub_data_api`; người dùng không bị ảnh hưởng.
  - Ngoài-3: phép kiểm chạy đồng thời (E9) báo đỏ oan khi role đã có sẵn trên cụm dùng chung, ví dụ sau khi 141 áp lên máy thu.
  - Ngoài-4: ô phá «thiếu bảng trong lược đồ mẫu» có thể xanh vì lý do rộng hơn dự định, nên chiều đỏ của AC-5 kém chặt hơn vẻ ngoài.
  - Ngoài-5: dòng «không còn role sót trên cụm dùng chung» của E9 không thể đỏ do cây đang kiểm.
  - Ngoài-6: bước lùi ở DB cuối có thể giữ lại role NOLOGIN mà bộ kiểm vẫn cho qua; gỡ tay được.
