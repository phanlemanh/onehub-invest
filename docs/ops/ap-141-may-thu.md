# Tờ áp máy thu — migration 141 khách API (PB13 bốn bảng khách API)

Áp `db/migrations/141_khach_api.sql` lên DB máy thu (Mac mini, `:5433`, DB `oneinvest`). Tờ này có năm thứ theo luật «Chữ ký Cổng Bằng
chứng kèm lời áp» (AGENTS.md): lệnh áp, số chạy thử, sao lưu trước, cách lùi, lệnh kiểm sau.

> **Trạng thái 09/12: CHƯA ÁP. Cần lời riêng của Mạnh.** Chữ ký PB13 không phủ việc áp vì hồ sơ PB13 thiếu tờ áp năm thứ (sổ quyết định
> `_acceptance/khach-api-bon-bang-va-quyen/decisions.jsonl`, dòng `d-20261130T221337Z-33`). Tờ này không sửa hồ sơ PB13 đã gộp, không đổi phép đo của hồ sơ nào.

## Vì sao cần áp

Đầu tệp 141 ghi «Hàng này chỉ áp trên máy thu và DB thử», nhưng DB máy thu chưa có bốn bảng. Bản mẫu DB lượt chép từ máy thu, nên mọi
lượt chạy trọn bộ test data-api trên bản chép (`db/db-thu.sh … --chay`) trượt 22 ca của PB14, PB15 và PB18 với lỗi
`relation "api_clients" does not exist`. Đó là lý do eval E6 của PB4 «ảnh tin qua API kho riêng» (#735) đỏ khi ghim lại trên M5 ngày
09/12 (lan_id `repin-20261209T004623Z-22697`, 85 ca, 63 qua, 22 trượt). HT61 «CI chạy test data-api» (#701) chờ #735 gộp. GS chọn lối
áp 141 rồi chép lại bản mẫu, không đổi phép đo E6.

Bốn bảng ở máy thu **có nhưng rỗng**: tài khoản khách sống trên cloud, `pipeline/sync-cloud.mjs` không đẩy bốn bảng này (chỉ bảng trong
`CLOUD_ALLOW`). Không thuộc tầng A (AGENTS.md luật 6, sửa đổi 28/11 06:00Z). Áp cloud là việc khác, cần lời riêng khác.

## Năm thứ

Trong mọi lệnh dưới, `psql …` là
`docker exec -i -e PGPASSWORD=oneinvest one-invest-db psql -U oneinvest -h localhost -d oneinvest -X -v ON_ERROR_STOP=1`.
Chạy từ checkout chính `~/dev/onehub-invest` đứng ở `main` (có 141 từ PR PB13), trên Mac mini, dưới khoá `s4` của đợt.

### 1. Sao lưu trước

141 chỉ TẠO MỚI bốn bảng, một hàm, sáu policy; không sửa, không xoá dòng hay bảng nào có sẵn. Không có dữ liệu nào để mất. Hai thứ có
sẵn mà 141 có thể chạm, ghi lại trước khi áp:

- Role `onehub_data_api` là role của cả cụm `:5433`, có thể đã có từ các DB thử (trên cụm M5 nó có sẵn, `NOLOGIN`). 141 chạy
  `ALTER ROLE onehub_data_api NOLOGIN` khi role đã có. Ghi thuộc tính role trước:

  ```bash
  mkdir -p ~/onehub-backups/db && docker exec -e PGPASSWORD=oneinvest one-invest-db pg_dumpall -h localhost -U oneinvest --roles-only \
    | /usr/bin/grep -E 'onehub_data_api' > ~/onehub-backups/db/truoc-141-role-$(date -u +%Y%m%dT%H%M%SZ).sql
  ```

  Tệp rỗng nghĩa là role chưa có. Tệp có dòng `WITH … LOGIN` thì DỪNG, báo GS: 141 sẽ tắt đăng nhập của role.
- Tiền kiểm (mong bốn ô `-`, nếu có ô nào khác `-` thì DỪNG, báo GS — DB đã có một phần 141):

  ```bash
  psql … -Atc "SELECT coalesce(to_regclass('api_clients')::text,'-'), coalesce(to_regclass('api_agreements')::text,'-'),
    coalesce(to_regclass('api_keys')::text,'-'), coalesce(to_regclass('api_usage_daily')::text,'-'),
    coalesce(to_regprocedure('api_layers_khong_trung(text[])')::text,'-')"
  ```

### 2. Số chạy thử

Chạy trên M5 ngày 09/12 lúc 01:19Z, DB lượt `oneinvest_suite_thu141_25144` chép từ bản mẫu máy thu (chú thích bản mẫu
`oneinvest_may_thu:e7f4a355…`, chép 08/12 07:39Z), mã ở `main` `5c3cb891`, tệp 141 có sha256 bắt đầu `7e0db7181d3a1905`. Lệnh:
`~/.local/share/onehub/thu-141-m5.sh` (bọc `db/db-thu.sh oneinvest_suite_thu141 --chay`; không chạm DB máy thu).

| Bước | Kết quả |
|---|---|
| Trước khi áp | bốn bảng vắng; role `onehub_data_api` có sẵn, `rolcanlogin = f` |
| Áp lần 1 | thoát 0, dưới 1 giây; NOTICE «141: không có role anon/authenticated — bỏ qua REVOKE» |
| Sau lần 1 | bốn bảng có; số dòng `0 · 0 · 0 · 0`; role `NOLOGIN` |
| Quyền role | `api_clients`, `api_agreements`, `api_keys`: `SELECT`; `api_usage_daily`: `INSERT, SELECT, UPDATE` |
| Áp lần 2 | thoát 0; ảnh chụp đối tượng (cột, ràng buộc, chỉ mục, policy, quyền, RLS — 77 dòng) giống lần 1 từng byte |
| Lùi (`lui-141.sql`) | thoát 0; bốn bảng vắng; role giữ lại vì còn dùng ở DB thử khác của cụm (NOTICE «role còn dùng ở …») |
| Áp lại sau lùi | thoát 0; bốn bảng có, 0 dòng; ảnh chụp đối tượng giống lần 1 |

Áp thật trên máy thu phải ra đúng các dòng «Sau lần 1» và «Quyền role» ở trên. Lệch thì DỪNG, báo GS, không tự sửa cho khớp.

### 3. Lệnh áp

```bash
cd ~/dev/onehub-invest && git pull --ff-only origin main
psql … < db/migrations/141_khach_api.sql
```

Một lần, dưới khoá `s4`. Không dùng `psql -1` (tệp có khối `DO` tạo role; chạy lại vẫn an toàn vì mọi lệnh idempotent).

### 4. Lệnh kiểm sau

```bash
psql … -Atc "SELECT to_regclass('api_clients'), to_regclass('api_agreements'), to_regclass('api_keys'), to_regclass('api_usage_daily')"
psql … -Atc "SELECT (SELECT count(*) FROM api_clients), (SELECT count(*) FROM api_agreements), (SELECT count(*) FROM api_keys),
  (SELECT count(*) FROM api_usage_daily)"
psql … -Atc "SELECT rolname, rolcanlogin FROM pg_roles WHERE rolname = 'onehub_data_api'"
psql … -Atc "SELECT table_name, string_agg(privilege_type, ',' ORDER BY privilege_type) FROM information_schema.role_table_grants
  WHERE grantee = 'onehub_data_api' GROUP BY table_name ORDER BY 1"
```

Mong: bốn tên bảng; `0|0|0|0`; `onehub_data_api|f`; bốn dòng quyền đúng bảng ở mục 2. Sau đó (việc của GS, ngoài tờ này): chép lại bản mẫu
DB lượt sang M5 để lượt ghim lại PB4 (#735) và HT61 (#701) đọc được bốn bảng.

### 5. Cách lùi

Chỉ khi bốn bảng rỗng (tệp lùi tự kiểm và ném lỗi khi còn dòng):

```bash
psql … < db/migrations/lui/lui-141.sql
```

Tệp lùi xoá bốn bảng, hàm `api_layers_khong_trung`, quyền schema của role ở DB này; chỉ xoá role khi role không còn dùng ở DB nào khác
của cụm. Role có sẵn trước khi áp (mục 1) thì sau lùi khôi phục thuộc tính theo tệp sao lưu role nếu nó khác `NOLOGIN`.
