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
| 148_gan_tin_len_cloud | view `offer_registry_link`, `registry_buildings` (VT1, đã ở main qua #651) | không | không |
| 152_group_writing_conventions | `group_writing_conventions` + view, trigger (đã ở main qua #660; oneinvest_may_thu trên M5 cũng chưa có) | không | không |

Ghi chú: GS nhắc «141 tạo role cấp cụm». Trên main, migration tạo role là **139** (`sync_swap`); 141 không có trên main.
Role `sync_swap` đã có trên cụm M5 (do lượt test HT10 hay HT47 tạo), nên áp 139 chỉ thêm GRANT trong `oneinvest`.

Ca đỏ của CG11 (4 ca CG19) chỉ cần **121**. Áp tối thiểu: 121, một tệp DDL, không role, không đổi dữ liệu.

## Dung lượng, chụp lại, lùi

- `oneinvest` 5,06 GB · `oneinvest_may_thu` 5,53 GB · `oneinvest_suite_mau` 4,10 GB.
- Đĩa VM Postgres: 9,6 GB trống (92%) lúc đo đầu; **đo lại 03/12 sau khi GS dừng lượt GCQ2 treo: 19 GB trống / 118 GB (84%)**, đã qua ngưỡng 10 GB.
- (Lần đo đầu) db-thu từ chối chép DB thử khi còn dưới 10 GB (thoát 4). Nghĩa là các lượt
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

## Bản sửa 03/12 (theo GS)

- 148 (#651) và 152 (#660) đã ở main. Bản đầu viết sai «148 chưa gộp main».
- GS trình Mạnh lối **áp riêng 121**. Bộ lệnh soạn sẵn ở dưới, **chưa chạy**: chạy theo thứ tự
  `kiem-truoc → dump → ap → kiem-sau`; `lui` nếu cần.
  - Bước `kiem-truoc` dừng khi khoá dựng mẫu `/tmp/onehub-db-thu-mau.lock` đang giữ, hoặc khi có pg_dump đang đọc `oneinvest`.
  - Bước `ap` tự giữ khoá đó trong lúc áp, để db-thu khác chờ chứ không chép mẫu giữa chừng.
  - Dump ghi ra đĩa Mac (`~/sao-luu-onehub/`), kiểm đọc được bằng `pg_restore -l`, kèm băm sha256.
  - 121 chỉ tạo hai bảng rỗng, nên `lui` chỉ cần DROP hai bảng. Dump để phòng ca xấu.
- Nháp `DB_THU_NGUON`: commit `721677b2e` trên nhánh `draft/db-thu-nguon`, chỉ ở M5 (worktree `cham1-dbthu-nguon`), chưa đẩy.
  - Thứ tự đọc nguồn: biến môi trường → dòng `DB_THU_NGUON=` trong tệp vai máy → `oneinvest`.
  - Nguồn chỉ được đọc. Dấu bản mẫu mang tiền tố nguồn, nên đổi nguồn thì mẫu tự dựng lại.
  - `scripts/db-thu.test.mjs` 39/39 xanh. Thêm ca DN-AC-1..3; hai đột biến (dump cứng `oneinvest`, bỏ tiền tố dấu) đều làm DN-AC-2 đỏ.

```bash
#!/usr/bin/env bash
# Áp RIÊNG migration 121 lên DB `oneinvest` của M5 — SOẠN SẴN, CHƯA CHẠY. Chạy chỉ khi có lời Mạnh qua GS.
# Dùng: bash ap-121-oneinvest-m5.sh <kiem-truoc|dump|ap|kiem-sau|lui>
# Mọi bước chạy trên container one-invest-db của M5; không chạm oneinvest_may_thu, không chạm cloud, không xoá DB nào.
set -euo pipefail
DX=(docker exec -i -e PGPASSWORD=oneinvest one-invest-db)
PSQL=("${DX[@]}" psql -U oneinvest -h localhost -At -v ON_ERROR_STOP=1 -d oneinvest)
GOC=${GOC:-/Users/manhphan/dev/onehub-invest}                      # tệp 121 lấy từ origin/main, không từ cây làm việc
SAO_LUU=${SAO_LUU:-$HOME/sao-luu-onehub}                             # ngoài VM, trên đĩa Mac
DUMP="$SAO_LUU/oneinvest-m5-truoc-121-$(date -u +%Y%m%d).dump"
KHOA=/tmp/onehub-db-thu-mau.lock                                    # khoá dựng mẫu của db/db-thu.sh

ton_tai() { "${PSQL[@]}" -c "SELECT to_regclass('offer_inferred_price_range') IS NOT NULL, to_regclass('inferred_label_backtest') IS NOT NULL"; }

case "${1:?bước}" in
  kiem-truoc)
    # 1) không db-thu nào đang dựng mẫu từ oneinvest; 2) không pg_dump nào đang đọc oneinvest; 3) đĩa VM ≥ 10 GB; 4) 121 chưa áp
    [ ! -d "$KHOA" ] || { echo "ĐANG dựng mẫu (khoá $KHOA, pid $(cat $KHOA/pid 2>/dev/null)) — chờ"; exit 1; }
    n=$("${DX[@]}" psql -U oneinvest -h localhost -At -d postgres -c "SELECT count(*) FROM pg_stat_activity WHERE datname='oneinvest' AND (application_name ILIKE '%pg_dump%' OR query ILIKE 'COPY %TO stdout%')")
    [ "$n" = 0 ] || { echo "có $n pg_dump đang đọc oneinvest — chờ"; exit 1; }
    "${DX[@]}" df -BG --output=avail /var/lib/postgresql | tail -1
    echo "121 đã có (bảng, sổ): $(ton_tai)"
    ;;
  dump)
    mkdir -p "$SAO_LUU"
    # -Fc nén; ghi ra đĩa Mac qua stdout, không chiếm chỗ trong VM
    "${DX[@]}" pg_dump -U oneinvest -h localhost -Fc --no-owner --exclude-extension=pg_cron --exclude-schema=cron oneinvest > "$DUMP"
    ls -lh "$DUMP"
    # kiểm dump đọc được: liệt mục lục, đếm số mục TABLE DATA; mã khác 0 = dump hỏng
    "${DX[@]}" pg_restore -l < "$DUMP" > "$DUMP.toc"
    echo "mục lục: $(wc -l < "$DUMP.toc") dòng · TABLE DATA: $(grep -c 'TABLE DATA' "$DUMP.toc")"
    shasum -a 256 "$DUMP" | tee "$DUMP.sha256"
    ;;
  ap)
    [ -s "$DUMP" ] || { echo "chưa có dump $DUMP — chạy bước dump trước"; exit 2; }
    [ ! -d "$KHOA" ] || { echo "đang dựng mẫu — chờ"; exit 1; }
    # giữ khoá dựng mẫu trong lúc áp để db-thu khác chờ, không chép oneinvest giữa chừng
    mkdir "$KHOA" && echo $$ > "$KHOA/pid"; trap 'rm -rf "$KHOA"' EXIT
    git -C "$GOC" fetch -q origin main
    git -C "$GOC" show origin/main:db/migrations/121_offer_inferred_price_range.sql \
      | "${PSQL[@]}" -1 -f -                                          # một giao dịch: lỗi thì không đổi gì
    echo "áp xong: $(ton_tai)"
    ;;
  kiem-sau)
    echo "bảng, sổ: $(ton_tai)"                                        # mong t|t
    "${PSQL[@]}" -c "SELECT count(*) FROM offer_inferred_price_range"  # mong 0 (bảng mới, chưa chấm)
    "${PSQL[@]}" -c "SELECT conname FROM pg_constraint WHERE conname='offer_inferred_price_range_nhan_check'"
    "${PSQL[@]}" -c "SELECT to_regclass('offer_inferred_price_range_nhan_idx') IS NOT NULL"
    # áp lại lần hai không lỗi (tệp idempotent)
    git -C "$GOC" show origin/main:db/migrations/121_offer_inferred_price_range.sql | "${PSQL[@]}" -1 -f - >/dev/null && echo "áp lại: OK"
    # đối chứng lượt suite: 4 ca CG19 cần bảng này
    echo "chạy: cd <worktree> && node scripts/suite-neu-doi.mjs app_ui -- 'cd app && npm test'  (mong CG19-AC-1/2 xanh)"
    ;;
  lui)
    # 121 chỉ tạo hai bảng rỗng + chỉ mục + ràng buộc: lùi bằng DROP, không cần khôi phục dump.
    # Dump chỉ dùng khi DROP lỗi hay thấy thay đổi ngoài hai bảng.
    "${PSQL[@]}" -1 -c "DROP TABLE IF EXISTS inferred_label_backtest; DROP TABLE IF EXISTS offer_inferred_price_range;"
    echo "sau lùi: $(ton_tai)"                                         # mong f|f
    ;;
  *) echo "bước lạ: $1"; exit 2 ;;
esac
```
