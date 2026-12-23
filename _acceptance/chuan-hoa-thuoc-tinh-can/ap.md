# Tờ áp — DA77 chuẩn hoá thuộc tính căn nguồn kho

Chạy sau khi PR gộp, từ checkout chính ở `main`, trên DB máy thu. Một migration (181) chỉ áp ở DB máy thu, không DDL cloud, không khởi động lại dịch vụ. Thứ tự bắt buộc: sao lưu, 181, đối chiếu, rồi mới ghi; lệnh ghi tự từ chối khi chưa có 181. Lệch số quá mức ghi ở
mục 5 thì dừng và báo, không tự sửa cho khớp. Lời cần có: chữ ký Cổng Bằng chứng.

**Chỉ chạy `--ghi` đúng một lần. Không chạy lại `--ghi` trước khi hàng DA80 xong.** Lệnh đọc S08 ở lần thu mới nhất của từng dự án, nên căn nào đã rời bảng hàng S08
từ sau lượt ghi thì lượt `--ghi` kế rút số đã bù của căn đó, dù số vẫn đúng. Lệnh chỉ chạy tay, không nằm trong lịch nào. Đo trên bản chép ở M5 ngày 23/12: đọc theo
từng dự án bù 723 ô, đọc theo từng mã căn thì 790 ô; DA80 sửa cách đọc này kèm trần số ô mới. Lượt đối chiếu không cờ chỉ đọc, chạy lại lúc nào cũng được.

**Sau khi DA79 nối dự án S10, chưa chạy `--ghi` cho S10 tới khi đổi xong bảng quy đổi nhãn.** Mạnh chốt 23/12 lúc 14:06 (ROADMAP §3 mục 81):
shophouse có đất riêng là nhà phố, shop chân toà vẫn là mặt bằng; đổi mã sau khi DA12 xong. Bảng quy đổi nhãn S10 vẫn xếp Shophouse, TMDV là mặt bằng (commercial)
theo quyết định 18/11, và chữ ký của hàng này không chốt lại điều đó. Lượt áp của hàng này không ghi ô loại nhà nào.

## 1. Lệnh áp

Sao lưu theo mục 3, rồi áp migration 181 để số bù không theo bản chiếu lên cloud. Tệp chỉ thay hai view, chạy dưới một giây:

```bash
docker exec -i -e PGPASSWORD=oneinvest one-invest-db psql -U oneinvest -h localhost -d oneinvest -v ON_ERROR_STOP=1 -1 < db/migrations/181_ban_chieu_bo_so_bu.sql
```

Đối chiếu trước, chỉ đọc, đọc bảng in ra:

```bash
node pipeline/scripts/thuoc-tinh-can-nguon-kho.mjs
```

Dòng «BÙ ĐƯỢC» trong khoảng ở mục 5 thì ghi:

```bash
node pipeline/scripts/thuoc-tinh-can-nguon-kho.mjs --ghi --db-that
```

## 2. Số chạy thử

Đếm trên DB máy thu 22/12 16:04–16:06 giờ VN, chỉ đọc, bằng SQL viết riêng (`probes/dem-doc-lap.sql`). Lượt chấm E9 trên bản chép DB máy thu (M5, vòng 2) ra đúng bảng này.

| Dự án | Trường | Nguồn | Ô bù |
|---|---|---|---:|
| Grand Park | phòng ngủ | S08 | 497 |
| Grand Park | hướng | S08 | 26 |
| Ocean Park 1 | phòng ngủ | S08 | 30 |
| Ocean Park 2 | sàn | S08 | 85 |
| Ocean Park 2 | đất | S08 | 85 |
| **Tổng** | | | **723** |

Phát biểu của S16 trước khi ghi: 441.193 dòng, 84.822 căn. Số dòng ghi có thể nhiều hơn số ô vài dòng, vì căn hai hướng có hai dòng.

Lượt E9 ghi: `--ghi` 3,0 giây, thêm 730 dòng (723 ô bù và 7 ô chờ căn), rút 0; ghi lần hai thêm 0, rút 0; `--rut S08` rút 730, view về đúng như
trước. 424.046 ô S16 có số không đổi. S10 bù 0 ô: 0 trên 34 dự án S10 trong bảng nạp đã nối vào danh bạ. Bản chiếu lên cloud lệch 0 dòng trước, sau 181 và sau `--ghi`.

## 3. Sao lưu trước

```bash
mkdir -p ~/.oneinvest/sao-luu && docker exec -e PGPASSWORD=oneinvest one-invest-db pg_dump -U oneinvest -h localhost -d oneinvest -Fc -t field_assertions > ~/.oneinvest/sao-luu/da77-truoc-field-assertions.dump && ls -la ~/.oneinvest/sao-luu/da77-truoc-field-assertions.dump
```

## 4. Cách lùi

Rút mọi phát biểu của từng nguồn; dòng cũ còn lại với `retract_reason = 'lui-tay'`. Phép đo E6, E9 chứng view về đúng như trước khi ghi.

```bash
node pipeline/scripts/thuoc-tinh-can-nguon-kho.mjs --rut S08 --db-that
```

```bash
node pipeline/scripts/thuoc-tinh-can-nguon-kho.mjs --rut S10 --db-that
```

Migration 181 để nguyên được: không có số bù thì bản chiếu trùng từng dòng với trước 181 (E8, E9 đo). Chỉ gỡ khi cần, và chỉ sau hai lệnh rút ở trên: áp lại
thân `v_toa_l4` và `registry_units` của 173, câu sau đổi tên thành `v_chieu_units`.

## 5. Lệnh kiểm sau

```bash
docker exec -e PGPASSWORD=oneinvest one-invest-db psql -U oneinvest -h localhost -d oneinvest -At -c "SELECT rule_id, field, count(DISTINCT subject_key) FROM field_assertions WHERE rule_id LIKE 'ttc-%' AND retracted_at IS NULL GROUP BY 1, 2 ORDER BY 1, 2; SELECT 'S16', count(*) FROM field_assertions WHERE resource_name = 'Unit' AND evidence ->> 'nguon' = 'S16' AND retracted_at IS NULL"
```

- Tổng ô bù từ 650 tới 758; mỗi trường không quá: sàn 89, đất 89, hướng 27, phòng ngủ 553; loại nhà, tim tường, WC là 0. Ngoài khoảng thì lùi theo mục 4 và báo.
- Số bù không vào bản chiếu lên cloud. Câu sau phải in `0`:

```bash
docker exec -e PGPASSWORD=oneinvest one-invest-db psql -U oneinvest -h localhost -d oneinvest -At -c "SELECT count(*) FROM (SELECT DISTINCT subject_key, field, value FROM field_assertions WHERE rule_id LIKE 'ttc-%' AND retracted_at IS NULL) f JOIN v_chieu_units u ON u.unit_key = f.subject_key WHERE to_jsonb(u) ->> f.field IS NOT NULL"
```

- Số dòng S16 bằng số đếm ngay trước khi ghi.
- Chạy lại lệnh đối chiếu ở mục 1 (không cờ, không `--ghi`): in «cần thêm 0, rút 0». In «rút» lớn hơn 0 thì không ghi, báo giám sát.
- Mở `/ops/registry` của Grand Park ở máy thu: căn được bù hiện nhãn S16 và S08; dòng đầu trang vẫn là «S16 · thu» với ngày thu S16.
