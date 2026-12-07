# Áp máy thu TS1 — migration 169 và lượt transform S06 đầy đủ

Hồ sơ áp theo luật «chữ ký Cổng Bằng chứng kèm lời áp» (AGENTS.md): chữ ký Cổng Bằng chứng phủ đúng các lệnh dưới đây trên DB máy thu
(Mac mini, :5433), áp sau khi PR gộp, từ checkout chính ở `main`. Phần cloud ở `../ap-cloud/ap.md`, áp SAU tờ này.

## Lệnh áp

1. Kiểm không có lượt nạp hay sync đang chạy: `pgrep -fl 'chotot-daily|transform-chotot|zalo-import-daily|sync-cloud|cloud-sync'` phải
   rỗng. Lượt S06 nhỏ (`--phan-moi`) nhường khoá S06; lượt đầy đủ chờ khoá.
2. Migration 169 — từng câu một giao dịch (không `-1`): câu nào xong là nhả khoá, không giữ `sale_offer_records` trong lúc chờ view
   (bài học 40P01 của PL37). `lock_timeout=5s`: không lấy được khoá thì psql thoát khác 0, chạy lại cả tệp (tệp chạy lại an toàn).

   ```bash
   cd ~/dev/onehub-invest
   docker exec -i -e PGPASSWORD=oneinvest -e PGOPTIONS='-c lock_timeout=5s' one-invest-db psql -h 127.0.0.1 -U oneinvest -d oneinvest -X -v ON_ERROR_STOP=1 < db/migrations/169_thuoc_tinh_nguon_s06.sql
   ```

3. Lượt transform S06 đầy đủ (đọc trọn bảng stg, ghi phát biểu bốn trường với `replaceOwn`, phân xử lên cột chuẩn). Lượt đêm
   `chotot-daily` cũng làm đúng việc này; chạy tay để có số ngay:

   ```bash
   cd ~/dev/onehub-invest && DATABASE_URL=postgres://oneinvest:oneinvest@localhost:5433/oneinvest node pipeline/transform-chotot.mjs
   ```

## Số chạy thử

Từ lượt M5 của E3: bản chép DB máy thu → DB lượt, áp 169, chạy lượt transform S06 đầy đủ, rồi chạy probe
`node _acceptance/thuoc-tinh-nguon-s06/probes/dem-may-thu.mjs --db "$TS1_DB_URL"`. Ghi lại đúng bảng probe in:

| Trường | Cột chuẩn | Đếm độc lập | Khoảng đích |
|---|---:|---:|---|
| tầng | 3.535 | 3.535 | 3.486–3.852 |
| hướng | 12.329 | 12.329 | 12.158–13.436 |
| nội thất | 42.879 | 42.879 | 42.284–46.734 |
| pháp lý | 36.581 | 36.581 | 36.005–39.795 |

Lượt M5 06/12, khởi động 2026-12-06T01:03:18Z, DB lượt `oneinvest_suite_ts1e3_86013` chép từ bản DB máy thu (tin S06 mới nhất
`last_seen` 2026-12-04 07:09Z), mã ở `baa276478`. Migration 169 áp sạch (rc 0). Lượt transform S06 đầy đủ chạy 377 giây: 168.417 tin
có giá và diện tích, 190.925 phát biểu mới, phân xử 168.417 tin, đổi 111.163. Probe: 92.767 tin S06 hiện được, nối đủ 92.767 bản thô,
cả bốn trường khớp, «KẾT: XANH»; chữ lạ (cảnh báo, không chặn): pháp lý 5. Chiều đỏ `--pha bo-ban-cong`: hướng 9.428, lệch đúng −2.901
bằng số căn hộ có mã ban công 1–8, «KẾT: ĐỎ — hướng: lệch -2901». Trên máy thu thật số sẽ lớn hơn chút vì có thêm tin từ sau 04/12.

## Sao lưu trước

Ngay trước bước 2, hai bảng mà lượt áp chạm:

```bash
mkdir -p ~/onehub-backup && docker exec -e PGPASSWORD=oneinvest one-invest-db pg_dump -h 127.0.0.1 -U oneinvest -d oneinvest -Fc \
  -t sale_offer_records -t field_assertions > ~/onehub-backup/ts1-truoc-$(date -u +%Y%m%dT%H%M%SZ).dump
```

Kèm số đếm trước để so khi lùi: `SELECT count(*) FROM field_assertions WHERE retracted_at IS NULL AND subject_key LIKE 'S06:%';`.

## Cách lùi

Theo thứ tự, từng câu một giao dịch, `lock_timeout=5s`:

1. Rút phát biểu bốn trường do lượt 169 ghi:
   `UPDATE field_assertions SET retracted_at = clock_timestamp(), retract_reason = 'lui-ts1'
     WHERE retracted_at IS NULL AND method_version = 'transform-chotot@169'
       AND field IN ('floor_raw', 'direction_faces', 'furnished', 'documents_available');`
2. Theo dòng «Lùi:» ở đầu `db/migrations/169_thuoc_tinh_nguon_s06.sql`: dựng lại view `sale_offers` bỏ ba cột cuối; vá ngược
   `resolve_offer_fields` (bỏ ba dòng mang `thuoc_tinh_169`, ba cột ở SET và hai bộ so); `DROP TRIGGER field_assertions_gia_tri_169`;
   `DROP COLUMN` ba cột của `sale_offer_records`; dựng lại CHECK bỏ `furnished`, `documents_available`.
3. Phân xử lại tin S06 để `floor_raw` về giá trị trước lượt: `SELECT resolve_offer_fields(NULL);`.

Không lùi được bằng các câu trên thì khôi phục hai bảng từ bản sao lưu (`pg_restore --clean -t …`), báo GS trước khi làm.
App dò cột (`hasOfferAttrs`), nên Trang tin không lỗi khi ba cột vắng.

## Lệnh kiểm sau

Chính probe của E3, chạy trên DB máy thu thật sau bước 3 (chỉ đọc, một kết nối):

```bash
cd ~/dev/onehub-invest && node _acceptance/thuoc-tinh-nguon-s06/probes/dem-may-thu.mjs --db postgres://oneinvest:oneinvest@localhost:5433/oneinvest
```

Phải in «KẾT: XANH»: cột chuẩn bằng đếm độc lập từng trường, số nằm trong khoảng đích. Báo số thật cạnh số chạy thử. Lệch thì dừng
và báo GS, không tự sửa cho khớp.
