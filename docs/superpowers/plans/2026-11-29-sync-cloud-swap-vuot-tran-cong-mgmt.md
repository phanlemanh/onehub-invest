# Kế hoạch HT47 — bước tráo cloud-sync qua kết nối Postgres bằng role sync_swap

Thiết kế ở `docs/superpowers/specs/2026-11-29-sync-cloud-swap-vuot-tran-cong-mgmt-design.md`.
- Mạnh duyệt Cổng Phạm vi lúc 00:04:59Z.
- Hỏi-1 «Có, cho tạo» lúc 00:28Z.
- T3: Mạnh duyệt Cổng 1.5 ngày 29/11 («duyệt kế hoạch, kèm hai chỉnh»).

## Thứ tự và rào

- **Bước 0** gọi cloud. Mỗi lời gọi đi trong một cửa sổ: lượt sync trước đã có dòng kết thúc, và còn ít nhất 12′ trước lượt kế.
- ~~Không chồng với phép đo sau áp của HT26~~ — bỏ ở Cổng 1.5 (Mạnh 29/11): HT26 đã áp và đo xong (#597). Bước 0 dùng bất kỳ
  cửa sổ nào đủ luật cửa sổ ở trên.
- **Mã:** Task 1–4 chỉ chạy ở máy, trên DB thử (`db/db-thu.sh`).
- **Không DDL cloud ngoài hai câu Mạnh cho:**
  - bước thử `CREATE ROLE … BYPASSRLS` + ROLLBACK (Task 0b);
  - áp migration 139 + đặt mật khẩu sau gộp, theo hồ sơ áp (Task 5).

| # | Việc | Tệp | Kiểm từng task | Phục vụ | independent |
|---|---|---|---|---|---|
| 0a | Soát cloud chỉ đọc: catalog RLS, policy, trigger (security definer hay invoker), FK từ bảng ngoài FILL tới FILL, chủ bảng của 22 bảng FILL. Ghi tệp catalog đã che tên nguồn, ghim băm, làm fixture. | `_acceptance/<slug>/probes/catalog-cloud.json`, `probes/doc-catalog-cloud.mjs` | tệp có đủ 22 bảng; đọc hai lần ra cùng băm | E12 | false |
| 0b | Thử `CREATE ROLE ht47_thu NOLOGIN BYPASSRLS` trong `BEGIN … ROLLBACK` qua mgmt | ghi kết quả vào `probes/thu-bypassrls.txt` | ROLLBACK; `pg_roles` không có `ht47_thu` sau đó | AC-11 | false |
| 1 | Migration 139: tạo role `sync_swap` LOGIN, không mật khẩu, BYPASSRLS; GRANT USAGE hai schema, quyền bảng §4 rút từ FILL và keep | `db/migrations/139_sync_swap_role.sql` | áp trên DB thử, chạy lại không lỗi; không có chữ PASSWORD | E2 | false |
| 2 | `buildSwapSql`: `statement_timeout` từ 120 s lên 300 s. `swapExecPg()`: ráp chuỗi kết nối từ `cloud.env`, `pg.Client` một kết nối, `client.query(sql)` trọn chuỗi, `finally` đóng. Nhánh lỗi: ROLLBACK, `end()`, ẩn mật khẩu khỏi thông điệp. | `pipeline/sync-cloud.mjs` | `node --check`; ca đơn vị ẩn mật khẩu | E1, E5, E7 | false |
| 3 | `syncOnce`: chọn đường. Có khoá thì thử nối trước BEGIN; hỏng thì `WARN swap qua mgmt: <lý do>` rồi đi mgmt. Hỏng sau BEGIN thì `SYNC FAIL [swap]`, không thử lại. Đo giây tráo, quá 75 s in `WARN swap chậm`, đưa vào `ops_heartbeat`. | `pipeline/sync-cloud.mjs`, đường ghi heartbeat sẵn có | ca DB thử | E1, E4, E5, E6 | false |
| 4 | Bộ test `pipeline/sync-cloud-swap-pg.test.mjs` dưới `db/db-thu.sh`. Dựng 22 bảng có RLS, policy, trigger, chủ bảng từ catalog 0a; role `sync_swap` thật; ca E1–E8, E11, E12 và từng chiều đỏ. Lệnh đặt mật khẩu `scripts/sync-swap-mat-khau.mjs` gửi bộ kiểm SCRAM, ghi `cloud.env` chmod 600. | test, script, `_acceptance/config.yaml` (khoá `ht47_*`) | `bash db/db-thu.sh … --chay node --test …` xanh; phá thử từng chiều đỏ | E1–E8, E11, E12, E10 | false |
| 5 | Hồ sơ áp `ap-may-thu/README.md`, đủ năm mục. Sao lưu trước: dấu vân tay cloud + `pg_dump --schema-only` vai trò. | `_acceptance/<slug>/ap-may-thu/` | `kiem-ho-so` (như HT26) | E9 | false |
| 5a | Lệnh áp: sau gộp, `mgmt` áp 139; đặt mật khẩu bằng script; ghi khoá vào `cloud.env`. | | | | |
| 5b | Kiểm sau: lượt «sync xong» qua pooler, `max(swapped_at)` mới. | | | | |
| 5c | Cách lùi: xoá khoá khỏi `cloud.env` thì rơi về mgmt ngay; sau đó `REVOKE` / `DROP ROLE` (lời Mạnh). | | | | |

## Lựa chọn có tải

- Một kết nối mỗi lượt, đóng ngay sau bước tráo. Không giữ pool, để không có phiên `sync_swap` treo giữa các lượt.
- Ráp chuỗi kết nối lúc chạy từ ba khoá `SYNC_SWAP_HOST`, `SYNC_SWAP_USER`, `SYNC_SWAP_PASSWORD` trong `cloud.env`.
  - Không lưu nguyên chuỗi, để thông điệp lỗi của `pg` không bao giờ chứa mật khẩu.
  - Bộ ẩn thay mọi lần xuất hiện của mật khẩu bằng `***` trước khi in.
- Task 0b chạy TRƯỚC Task 1. Nếu `postgres` của Supabase không tạo được role BYPASSRLS thì dừng và báo GS. Lối thay (policy riêng cho
  role) là một quyết định mới.
