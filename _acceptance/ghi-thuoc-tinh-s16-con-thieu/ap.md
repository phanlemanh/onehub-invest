# Tờ áp — DA81 ghi thuộc tính căn S16 còn thiếu

Chạy sau khi PR gộp, từ checkout chính ở `main`, trên DB máy thu, và sau khi DA77 đã áp (đã áp 24/12). Không migration, không DDL cloud, không khởi động lại dịch vụ. Lời cần có: chữ ký
Cổng Bằng chứng; duyệt phạm vi chưa phải lời chạy `--ghi`. Giữ khoá `s4` của Mac mini (slug `ap-ghi-thuoc-tinh-s16-con-thieu`) suốt từ mục 1 tới hết mục 5, kể cả lượt chạy thử, vì chạy thử cũng ghi
trong giao dịch rồi huỷ. Mất khoá giữa chừng thì dừng, không ghi. Lệch số quá mức ghi ở mục 5 thì dừng và báo, không tự sửa cho khớp.

Lượt `cloud-sync` kế sau khi ghi đưa số mới của khoảng 2.766 căn lên cloud: diện tích, phòng ngủ, WC, loại hình. Diện tích đất, tim tường và hướng chỉ ở máy thu.

## 1. Lệnh áp

Sao lưu theo mục 3 trước. Rồi chạy thử, đọc bảng in ra, so với mục 2:

```bash
node pipeline/scripts/thuoc-tinh-can-s16.mjs
```

Bộ số trong khoảng của mục 5 thì ghi, và chép lại `run_id` ở dòng cuối vì cách lùi cần nó:

```bash
node pipeline/scripts/thuoc-tinh-can-s16.mjs --ghi --db-that
```

Lệnh tự huỷ trọn và thoát 1 khi in «huỷ: còn N toà rời danh bạ lên cloud». Gặp dòng ấy thì không chạy lại, báo giám sát.

## 2. Số chạy thử

Chạy trọn trên bản chép DB máy thu ngày 24/12, sau khi DA77 đã áp (`probes/may-thu.sh`): chạy thử, `--ghi`, ghi lần hai, lùi, ghi lại. Mọi ô bằng câu đếm SQL viết riêng (`probes/dem-doc-lap.sql`), và trùng
mốc đo ngày 20–21/12. `--ghi` mất khoảng 3 giây; 2.766 căn trên bản chiếu có thêm số, 0 ô đang có số bị đổi hay mất, `v_toa_l4` giữ 25, không dòng cũ nào bị rút:

| Trường | Dòng ghi | Ô để trống |
|---|---:|---:|
| sàn, thông thuỷ | 3.046 | 0 |
| tim tường | 136 | 0 |
| đất | 2.910 | 0 |
| phòng ngủ | 2.911 | 0 |
| WC | 70 | 0 |
| hướng | 2.748 | 0 |
| loại hình | 661 | 2.258 |
| **Tổng** | **12.482** | **2.258** |

Ô loại hình để trống: khu thấp tầng chưa tách từng nhà 1.739 (Ocean Park 3 1.594, Ocean Park 2 145); shophouse thấp tầng 519 (Ocean Park 3 189, Ocean Park 2 166, Grand Park 151, Ocean Park 1 13).
Ghi nốt các ô này là chạy lại đúng lệnh trên sau khi DA12 và DA80 xong, và là một lượt áp riêng.

## 3. Sao lưu trước

```bash
mkdir -p ~/.oneinvest/sao-luu && docker exec -e PGPASSWORD=oneinvest one-invest-db pg_dump -U oneinvest -h localhost -d oneinvest -Fc -t field_assertions > ~/.oneinvest/sao-luu/da81-truoc-field-assertions.dump && ls -la ~/.oneinvest/sao-luu/da81-truoc-field-assertions.dump
```

Ghi lại số trước khi áp, để so ở mục 5:

```bash
docker exec -e PGPASSWORD=oneinvest one-invest-db psql -U oneinvest -h localhost -d oneinvest -At -c "SELECT 'v_toa_l4', count(*) FROM v_toa_l4 UNION ALL SELECT 'toa', count(*) FROM registry_buildings UNION ALL SELECT 'can', count(*) FROM registry_units"
```

## 4. Cách lùi

Thay `<run_id>` bằng `run_id` mà lượt `--ghi` in ra. Câu này chỉ rút dòng của đúng lượt ấy; dòng cũ còn lại với lý do `lui-tay`:

```bash
docker exec -e PGPASSWORD=oneinvest one-invest-db psql -U oneinvest -h localhost -d oneinvest -At -c "WITH l AS (UPDATE field_assertions SET retracted_at = clock_timestamp(), retract_reason = 'lui-tay' WHERE run_id = '<run_id>' AND resource_name = 'Unit' AND evidence ->> 'nguon' = 'S16' AND retracted_at IS NULL RETURNING 1) SELECT count(*) FROM l"
```

Số in ra phải bằng số `dong_moi` của lượt ghi. Lượt `cloud-sync` kế đưa bản chiếu về như trước. Số khách API đã đọc trong lúc ấy thì không lấy lại được. Câu lùi không dựng lại dòng cũ bị rút, nên lượt
ghi phải in `rut_lan_thu_truoc 0` và «rút 0 phát biểu vì mơ hồ toà»; khác 0 ở lượt chạy thử thì dừng trước khi ghi.

## 5. Lệnh kiểm sau

```bash
docker exec -e PGPASSWORD=oneinvest one-invest-db psql -U oneinvest -h localhost -d oneinvest -At -c "SELECT 'v_toa_l4', count(*) FROM v_toa_l4 UNION ALL SELECT 'toa', count(*) FROM registry_buildings; SELECT regexp_replace(split_part(a.value, '/', 1), '^[a-z0-9]+-', '') AS du_an, count(DISTINCT f.subject_key) FROM field_assertions f JOIN registry_aliases a ON a.object_key = f.subject_key AND a.source = 'S16' AND a.kind = 'ma_nguon' AND a.retired_at IS NULL WHERE f.resource_name = 'Unit' AND f.evidence ->> 'nguon' = 'S16' AND f.retracted_at IS NULL GROUP BY 1 ORDER BY 1"
```

- Lượt ghi: 3.046 căn, 12.482 dòng, để trống 1.739 và 519. Lệch quá 5% ở bất kỳ số nào thì lùi theo mục 4 và báo.
- `v_toa_l4` và số toà đúng bằng số ghi lại ở mục 3.
- Căn có số của S16: Ocean Park 3 từ 2.797 lên 4.599, Ocean Park 2 từ 9.791 lên 10.530, Grand Park từ 37.591 lên 37.990, Ocean Park 1 từ 32.097 lên 32.203.
- Sau lượt `cloud-sync` kế, `registry_units` ở máy thu vẫn bằng số căn ghi lại ở mục 3:

```bash
docker exec -e PGPASSWORD=oneinvest one-invest-db psql -U oneinvest -h localhost -d oneinvest -At -c "SELECT count(*), count(living_area), count(bedrooms), count(property_type) FROM registry_units"
```

- Chạy lại lệnh không cờ: `dong_moi 0`, `rut_lan_thu_truoc 0`.
- Mở `/ops/registry` của Ocean Park 3 ở máy thu: căn thấp tầng có diện tích, cột Loại hình hiện «Chưa chốt loại hình».
