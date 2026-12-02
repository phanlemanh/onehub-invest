# oneinvest trên M5 thiếu migration so với main: bản trình GS (chỉ đọc, 03/12)

Cách đo: repo không có bảng sổ migration. Với mỗi tệp `db/migrations/*.sql` của origin/main (117 tệp), tôi rút các đối tượng
mà tệp tạo ra (bảng, view, chỉ mục, hàm, cột thêm, role) rồi kiểm từng đối tượng trên `oneinvest` và `oneinvest_may_thu` của M5.
Tệp nào cả hai DB cùng «thiếu» là dương tính giả (đối tượng bị tệp sau đổi tên hoặc xoá): 038, 056, 059, 066, 085, nên bỏ qua.

## Thiếu trên oneinvest M5 (oneinvest_may_thu có đủ, trừ 152)

| Migration | Thiếu | Role | Đổi dữ liệu khi áp |
|---|---|---|---|
| 121_offer_inferred_price_range | bảng `offer_inferred_price_range`, chỉ mục, `inferred_label_backtest` | không | không (chỉ DDL) |
| 129_ghi_tam_lo | `ghi_tam_lo`, `ghi_tam_o`, cột `enrichment_proposals.lo_id`, hàm `rut_lo_ghi_tam` | không | **CÓ**: INSERT tối đa 3 lô vào `ghi_tam_lo`, UPDATE `enrichment_proposals.lo_id` (chỉ dòng applied/corroborated trước 24/11) |
| 130_v_s09_db_quy_can | 3 view `v_s09_db_*` | không | không |
| 139_sync_swap_role | grant cho `sync_swap` trên `sync_stage.*` (grant hiện = f) | **CREATE/ALTER ROLE sync_swap** (role cấp cụm, **đã có sẵn** trên cụm M5: LOGIN, BYPASSRLS) | không; chỉ GRANT |
| 140_source_registry_slo_hours | cột `source_registry.slo_hours` | không | **CÓ**: UPDATE 1 dòng `source_registry` (S02: cadence 24, slo 192) |
| 143_phuong_khong_trai_du_an | hàm `resolve_offer_area_trai_tinh`, vá `resolve_offer_fields` | không | không lúc áp (UPDATE nằm trong hàm, chạy ở lượt phân xử sau) |
| 145_giu_nhan_trai_tinh | vá tiếp `resolve_offer_fields` (phải áp sau 143) | không | không |
| 148_gan_tin_len_cloud | view `offer_registry_link`, `registry_buildings` (của VT1, **chưa gộp main**: oneinvest_may_thu có vì lượt chấm VT1) | không | không |
| 152_group_writing_conventions | `group_writing_conventions` + view, trigger | không | không (máy thu cũng chưa áp) |

Ghi chú: GS nhắc «141 tạo role cấp cụm». Trên main, migration tạo role là **139** (`sync_swap`); 141 không có trên main.
Role `sync_swap` đã có trên cụm M5 (do lượt test HT10 hay HT47 tạo), nên áp 139 chỉ thêm GRANT trong `oneinvest`.

Ca đỏ của CG11 (4 ca CG19) chỉ cần **121**. Áp tối thiểu: 121, một tệp DDL, không role, không đổi dữ liệu.

## Dung lượng, chụp lại, lùi

- `oneinvest` 5,06 GB · `oneinvest_may_thu` 5,53 GB · `oneinvest_suite_mau` 4,10 GB.
- **Đĩa VM Postgres còn 9,6 GB / 118 GB (92%).** db-thu từ chối chép DB thử khi còn dưới 10 GB (thoát 4). Nghĩa là các lượt
  db-thu mới có thể đã bị chặn, hoặc sắp bị chặn. Đây là việc riêng, nên dọn trước.
- Chụp trước khi áp: `pg_dump -Fc oneinvest > ~/sao-luu/oneinvest-m5-truoc-121-<ngày>.dump`, ngoài VM, nén khoảng 1–1,5 GB.
  Không dùng `createdb -T oneinvest` vì cần không ai đang nối (hiện có 2 kết nối) và tốn thêm 5 GB trong VM.
- Lùi 121: `DROP TABLE IF EXISTS inferred_label_backtest, offer_inferred_price_range CASCADE;`, hoặc khôi phục bản dump.
  Lùi 129, 140 phải dùng bản dump, vì hai tệp này đổi dữ liệu.
- Sau khi áp, mẫu `oneinvest_suite_mau` tự dựng lại ở lượt db-thu kế (dấu lược đồ đổi). Lượt nào đang chép dở thì
  db-thu chép lại một lần.

## Lối không chạm oneinvest

1. **Lấy mẫu từ oneinvest_may_thu.** db-thu hiện cố định nguồn là `oneinvest` (pg_dump dòng 212, `DOC_CHUNG`), không có biến
   đổi nguồn. Muốn đi lối này cần một PR nhỏ thêm `DB_THU_NGUON` (mặc định `oneinvest`, M5 đặt `oneinvest_may_thu`),
   theo khuôn `gan-tin-db.sh chon-nguon` của VT1 (tệp vai máy `~/.config/onehub/hai-may.env`). `oneinvest_may_thu` đã có
   121–145. Cái giá: thêm 0,5 GB mỗi mẫu, và mẫu mang dữ liệu tầng A. Dữ liệu này đã nằm trong DB thử trên M5 theo lời
   26/11 nên không phát sinh luồng mới.
2. **Chấm phần app_ui của CG11 trên Mac mini**, nơi `oneinvest` đã có 121. M5 giữ nguyên.
3. **Chạy suite app_ui bằng `--chay-trong`** (cụm dùng một lần, dựng từ migration của nhánh): đổi lệnh suite trong config,
   tức là đổi phép đo của mọi hồ sơ, nên không khuyên.

Khuyến nghị: lối 1, kèm dọn đĩa VM. Nếu cần gỡ CG11 ngay: lối 2.
