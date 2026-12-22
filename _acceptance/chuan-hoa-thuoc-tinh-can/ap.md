# Tờ áp — DA77 chuẩn hoá thuộc tính căn nguồn kho

Chạy sau khi PR gộp, từ checkout chính ở `main`, trên DB máy thu. Không migration, không đụng cloud, không khởi động lại dịch vụ. Lệch số quá mức ghi ở
mục 5 thì dừng và báo, không tự sửa cho khớp. Lời cần có: chữ ký Cổng Bằng chứng.

## 1. Lệnh áp

Đối chiếu trước, chỉ đọc, đọc bảng in ra:

```bash
node pipeline/scripts/thuoc-tinh-can-nguon-kho.mjs
```

Dòng «BÙ ĐƯỢC» trong khoảng ở mục 5 thì ghi:

```bash
node pipeline/scripts/thuoc-tinh-can-nguon-kho.mjs --ghi --db-that
```

## 2. Số chạy thử

Đếm trên DB máy thu 22/12 16:04–16:06 giờ VN, chỉ đọc, bằng SQL viết riêng (`probes/dem-doc-lap.sql`). Lượt chấm E9 chạy lại trên bản chép và in bảng thật.

| Dự án | Trường | Nguồn | Ô bù |
|---|---|---|---:|
| Grand Park | phòng ngủ | S08 | 497 |
| Grand Park | hướng | S08 | 26 |
| Ocean Park 1 | phòng ngủ | S08 | 30 |
| Ocean Park 2 | sàn | S08 | 85 |
| Ocean Park 2 | đất | S08 | 85 |
| **Tổng** | | | **723** |

Phát biểu của S16 trước khi ghi: 441.193 dòng, 84.822 căn. Số dòng ghi có thể nhiều hơn số ô vài dòng, vì căn hai hướng có hai dòng.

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

## 5. Lệnh kiểm sau

```bash
docker exec -e PGPASSWORD=oneinvest one-invest-db psql -U oneinvest -h localhost -d oneinvest -At -c "SELECT rule_id, field, count(DISTINCT subject_key) FROM field_assertions WHERE rule_id LIKE 'ttc-%' AND retracted_at IS NULL GROUP BY 1, 2 ORDER BY 1, 2; SELECT 'S16', count(*) FROM field_assertions WHERE resource_name = 'Unit' AND evidence ->> 'nguon' = 'S16' AND retracted_at IS NULL"
```

- Tổng ô bù từ 650 tới 758; mỗi trường không quá: sàn 89, đất 89, hướng 27, phòng ngủ 553; loại nhà, tim tường, WC là 0. Ngoài khoảng thì lùi theo mục 4 và báo.
- Số dòng S16 bằng số đếm ngay trước khi ghi.
- Chạy lại lệnh ở mục 1 lần nữa: in «cần thêm 0, rút 0».
- Mở `/ops/registry` của Grand Park ở máy thu: căn được bù hiện nhãn S16 và S08; dòng đầu trang vẫn là «S16 · thu» với ngày thu S16.
