# PB13 — kế hoạch thi công (khach-api-bon-bang-va-quyen)

Hợp đồng đã duyệt 30/11 (Hỏi-1..4 theo khuyến nghị). Design §2, §3. Hạng T3: kế hoạch này chờ duyệt ở Gate 1.5 trước khi viết mã.
Nhánh đứng trên ee5be6c4f; trước T4 GS gộp `main` 14a852d3f (có PB21 #615) vào nhánh ở Mac mini (4699b577f, 30/11).

| Task | Files | Verify | Phục vụ | independent |
|---|---|---|---|---|
| T1 — migration 141: bốn bảng, CHECK, chỉ mục duy nhất từng phần của thoả thuận, PK `(key_id, day)`, RLS + policy chỉ cho `onehub_data_api`; role `NOLOGIN` tạo nếu chưa có; GRANT theo design §2; khối `DO` REVOKE `anon`, `authenticated` khi hai role có mặt; đầu tệp ghi số, mục đích, «Áp cloud cần lời riêng của Mạnh», cách lùi | `db/migrations/141_khach_api.sql` | áp trên DB thử (`db/db-thu.sh`); `bash db/check-idempotent-tam.sh` | E1–E5, E7 | false |
| T2 — lùi: xoá bốn bảng theo thứ tự FK, REVOKE trong database đang lùi; `DROP ROLE` chỉ khi role không còn quyền ở database nào khác của cụm, còn thì in «role còn dùng ở <db>» | `db/migrations/lui/lui-141.sql` | áp 141 rồi lùi trên DB thử: 0 bảng, 0 policy, 0 quyền của hàng | E7 | true |
| T3 — lược đồ mẫu: bốn bảng cùng cột, ràng buộc, chỉ mục ở khúc cuối, không role, không khối Supabase; `seed.sql` không chèn dòng | `data-api/db/schema.sql` | dựng DB rỗng từ `schema.sql` + `seed.sql` | E5, E5b | true |
| T4 — mốc đối tượng của bộ soát tên nguồn (PB21): thêm bốn dòng `BASE TABLE api_*`, số phần tử 41 → 45 | `scripts/data-api-ten-nguon.test.mjs` | `bash scripts/data-api-ten-nguon-db.sh` | (không lan — xem câu hỏi Gate 1.5) | false (sau T3) |
| T5 — test AC-1..AC-4: 33 cột viết trước; 16 dòng hỏng + đối chứng hợp lệ; ma trận quyền 20 ô + bảng khác + gọi thật bằng `SET ROLE`; RLS, policy và giao dịch ROLLBACK có `anon`/`authenticated` kiểu Supabase với đối chứng dương | `_acceptance/khach-api-bon-bang-va-quyen/probes/luoc-do.test.mjs` | khoá `pb13` | E1–E4 | false (sau T1) |
| T6 — probe lược đồ mẫu: áp 141 hai lần; so cột, `pg_constraint`, `pg_get_indexdef` giữa DB thử và DB mẫu theo danh sách viết trước; bốn bảng rỗng | `_acceptance/khach-api-bon-bang-va-quyen/probes/mau.mjs` | khoá `pb13_mau` | E5 | false (sau T1, T3) |
| T7 — chiều đỏ tám ô (goc · bo-check · cap-delete · thieu-mau · mau-bo-pk · bo-policy · bo-revoke · khoa-tho) trên bản chép tạm; sửa chú thích khoá `pb13_pha` «sáu ô» thành «tám ô» | `_acceptance/khach-api-bon-bang-va-quyen/probes/pha.mjs`, `_acceptance/config.yaml` | khoá `pb13_pha` → «pha: đủ 8 ô» | E6 | false (sau T5, T6) |
| T8 — ranh giới tệp, không gọi Supabase, đầu migration, lùi chạy được | `_acceptance/khach-api-bon-bang-va-quyen/probes/pham-vi.mjs` | khoá `pb13_pham_vi` | E7 | false (cuối) |
| T9 — soát M5 `scripts/ci-test-local.mjs`, mọi test data-api, probe PB8 `dapi_smp_route` | — | thoát 0 (app QV-AC-5 là ca đã biết) | E5, E5b | false (cuối) |

Thứ tự: T1 → T2, T3 → T4 → T5 → T6 → T7 → T8 → T9.
