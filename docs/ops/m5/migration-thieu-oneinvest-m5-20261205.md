# DB `oneinvest` của M5 thiếu migration so với main f181dc3e (đo 05/12, chỉ đọc)

Do chấm-2 (M5) đo cho GS, để GS trình Mạnh xin lời áp. Chưa áp gì. db/migrations từ 73d009f85 tới f181dc3e không đổi (119 tệp).
Cách so: `so-migration-m5.mjs` (cùng thư mục) rút vật thể CREATE TABLE/VIEW/INDEX/FUNCTION/TYPE và ADD COLUMN của từng tệp, đếm
trong `oneinvest` và `oneinvest_may_thu`; 139 (role + quyền) và 145 (thân hàm) kiểm bằng tay.

| Tệp | `oneinvest` thiếu | `oneinvest_may_thu` |
|---|---|---|
| 129_ghi_tam_lo | 8/8: bảng ghi_tam_lo, ghi_tam_o; 1 index; 3 hàm; cột enrichment_proposals.lo_id, ghi_tam | đủ |
| 130_v_s09_db_quy_can | 3 view v_s09_db_* | đủ |
| 140_source_registry_slo_hours | cột source_registry.slo_hours | đủ |
| 143_phuong_khong_trai_du_an | hàm resolve_offer_area_trai_tinh | đủ |
| 145_giu_nhan_trai_tinh | thân resolve_offer_fields chưa có nhãn du-an-trai-tinh (áp sau 143) | đủ |
| 148_gan_tin_len_cloud | view offer_registry_link, registry_buildings | đủ |
| 152_group_writing_conventions | 2 bảng, 1 type, 1 view | đủ |
| 159_nguyen_van_theo_tin | cột sale_offer_records.building_name_post, subdivision_name_post | đủ |

Đủ: 121–128, 131, 138, 139, 155 và mọi tệp trước 129. Năm dòng lệch 038/056/059/066/085 bản chép cũng thiếu y hệt — vật thể đã
bị migration sau đổi tên/bỏ, không phải tệp chưa áp.

## Sao lưu trước (DB ≈5,1 GB; đĩa VM còn ≈188G)
```bash
mkdir -p ~/onehub-backups && docker exec -e PGPASSWORD=oneinvest one-invest-db pg_dump -U oneinvest -h localhost -Fc oneinvest > ~/onehub-backups/oneinvest-m5-truoc-mig.dump
docker exec -i one-invest-db pg_restore -l < ~/onehub-backups/oneinvest-m5-truoc-mig.dump | head -3
```

## Lệnh áp (thứ tự số, mỗi tệp một giao dịch, dừng ở lỗi đầu)
```bash
for n in 129 130 140 143 145 148 152 159; do f=$(git -C ~/dev/onehub-invest ls-tree --name-only f181dc3e db/migrations/ | grep "/${n}_"); echo "== $f"; git -C ~/dev/onehub-invest show f181dc3e:$f | docker exec -i -e PGPASSWORD=oneinvest one-invest-db psql -U oneinvest -h localhost -d oneinvest -v ON_ERROR_STOP=1 -1 -q || break; done
```

## Cách lùi
```bash
docker exec -e PGPASSWORD=oneinvest one-invest-db dropdb -U oneinvest -h localhost --force oneinvest
docker exec -e PGPASSWORD=oneinvest one-invest-db createdb -U oneinvest -h localhost oneinvest
docker exec -i -e PGPASSWORD=oneinvest one-invest-db pg_restore -U oneinvest -h localhost -d oneinvest --no-owner < ~/onehub-backups/oneinvest-m5-truoc-mig.dump
```

## Kiểm sau
```bash
REV=f181dc3e node docs/ops/m5/so-migration-m5.mjs      # tám dòng trên biến mất, còn năm dòng nhiễu
docker exec -e PGPASSWORD=oneinvest one-invest-db psql -U oneinvest -h localhost -d oneinvest -Atc "select count(*) from pg_proc where proname='resolve_offer_fields' and prosrc like '%du-an-trai-tinh%'"   # = 1
```

## Chạy thử (không cần lời riêng; ĐÃ LÀM 2026-12-04 22:52Z–22:55Z)
Dựng `oneinvest_suite_migthu` từ bản dump, áp vòng lặp trên với `-d oneinvest_suite_migthu`, so lại, xoá DB thử.
`so-migration-m5.mjs` nay đọc tên DB từ biến `DB` (mặc định `oneinvest`): `REV=f181dc3e DB=oneinvest_suite_migthu node …`.

### Số chạy thử
| Bước | Kết quả |
|---|---|
| Sao lưu `oneinvest` (`pg_dump -Fc`) | 38 giây, tệp 705M ở `~/onehub-backups/oneinvest-m5-truoc-mig.dump` |
| Dựng DB thử từ bản dump | 58 giây, `pg_restore` mã 0, 0 lỗi |
| So trước áp | 12 dòng thiếu: 8 tệp đề xuất + 5 dòng nhiễu đã biết (038/056/059/066/085) — 129 thiếu 8/8, 130 3/3, 140 1/1, 143 1/1, 148 2/2, 152 4/4, 159 2/3 (145 kiểm bằng thân hàm) |
| Áp 129, 130, 140, 143, 145, 148, 152, 159 | cả 8 tệp mã 0, mỗi tệp dưới 1 giây; 0 dòng lỗi; 152 in một NOTICE «trigger … does not exist, skipping» (DROP IF EXISTS, vô hại) |
| So sau áp | 5 dòng thiếu = đúng 5 dòng nhiễu đã biết; tám dòng đề xuất biến mất |
| Kiểm 145 (thân `resolve_offer_fields` có `du-an-trai-tinh`) | 1 |
| Xoá DB thử | 2026-12-04T22:55:14Z |

Kết luận: vòng lặp áp chạy sạch trên bản sao `oneinvest` của M5. Áp thật vẫn chờ lời Mạnh; trước khi áp thật chạy lại bước
sao lưu (bản dump trên là bản 22:52Z 04/12, dùng được nếu `oneinvest` chưa ghi gì từ đó).

## Áp thật (ĐÃ LÀM 2026-12-05 03:23Z–03:25Z, chấm-2)
Lời Mạnh qua GS, nguyên văn «M5: áp 8 migration» (gõ ở phiên GS khoảng 03:20Z 05/12). Chỉ DB `oneinvest` của M5; không chạm
`oneinvest_may_thu`. Lúc áp không có `pg_dump` nào đang đọc `oneinvest` (hai làn pipeline_that và làn pipeline_a đã dựng xong DB lượt).

| Bước | Kết quả |
|---|---|
| Sao lưu mới `pg_dump -Fc` | 03:23:58Z–03:24:36Z, mã 0, 38 giây, `~/onehub-backups/oneinvest-m5-truoc-mig-20261205.dump` 690M; `pg_restore -l` đọc được |
| 129_ghi_tam_lo | 03:24:41Z; mã thoát không đọc được (lỗi vỏ zsh `PIPESTATUS` trong vòng lặp, không phải lỗi SQL); `-1` một giao dịch và vật thể có đủ (2 bảng, 2/2 cột) nên đã commit trọn; vòng lặp dừng, chạy tiếp các tệp sau bằng bash |
| 130, 140, 143, 145, 148, 152, 159 | 03:24:51Z, mỗi tệp mã 0, dưới 1 giây; 152 in NOTICE «trigger … does not exist, skipping» như lượt thử |
| So sau áp (`so-migration-m5.mjs`) | còn đúng 5 dòng nhiễu đã biết (038/056/059/066/085); tám dòng đề xuất biến mất |
| Kiểm 145 | 1 |

Cách lùi: ba lệnh mục «Cách lùi» ở trên, thay tên tệp bằng `~/onehub-backups/oneinvest-m5-truoc-mig-20261205.dump`.
