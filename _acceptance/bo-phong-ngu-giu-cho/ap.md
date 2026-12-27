# Tờ áp — DA84 bỏ phòng ngủ giữ chỗ S16

Chạy sau khi hồ sơ đã ký và PR đã gộp, từ checkout chính ở `main`, trên DB máy thu. DA77, DA81, DA80 đã áp (24/12, 26/12). Không migration, không DDL cloud, không khởi động lại dịch vụ. Lời cần có: chữ ký Cổng Bằng chứng;
duyệt phạm vi chưa phải lời chạy `--ghi`. Giữ khoá `s4` của Mac mini (slug `ap-bo-phong-ngu-giu-cho`) từ mục 1 tới hết phần «làm ngay» của mục 5, kể cả lượt chạy thử, vì chạy thử cũng ghi trong giao dịch rồi huỷ. Mất khoá giữa
chừng thì dừng, không ghi. Phần «sau khi bản chiếu dựng lại» của mục 5 là lượt khoá riêng, đừng giữ khoá để chờ.

Lượt này chỉ rút số, không thêm số nào. Bản chiếu lên cloud được dựng lại khi cũ hơn 20 giờ, ở cuối một lượt `cloud-sync`, sau khi lượt ấy đã gửi xong. Vì vậy lượt in «lam-tuoi-ban-chieu: xong» vẫn gửi số cũ; API và cloud đổi ở lượt `cloud-sync` NGAY SAU lượt ấy, chậm nhất khoảng một ngày sau khi ghi.

## 1. Lệnh áp

Sao lưu theo mục 3 trước, và chạy xem trước lệnh bù (`node pipeline/scripts/thuoc-tinh-can-nguon-kho.mjs`) để ghi lại số ô mới, đổi, mất đang có. Rồi chạy thử, và so khối «PHÒNG NGỦ GIỮ CHỖ» với bảng thứ hai ở mục 2, từng cột một:

```bash
node pipeline/scripts/thuoc-tinh-can-s16.mjs
```

Khớp thì ghi, và chép lại `run_id` ở dòng cuối vì cách lùi cần nó:

```bash
node pipeline/scripts/thuoc-tinh-can-s16.mjs --ghi --db-that --du-kien-moi 0 --du-kien-doi 0 --du-kien-mat 19454
```

Số khai lấy từ tờ này, không chép từ lượt chạy thử. Một dòng của bảng lệch quá 1% hoặc quá 5 ô, lấy số lớn hơn, hoặc lượt chạy thử có ô mới hay ô đổi, thì dừng và báo giám sát kèm hai bảng, không tự sửa số cho khớp.

## 2. Số chạy thử

Đếm bằng SQL viết riêng (`probes/dem-doc-lap.sql`) trên DB máy thu ngày 26/12, sau lượt áp DA81. Lần thu S16 mới nhất lúc đo: 27/11.

| Dự án | Nhà thấp tầng | Gian hàng | Dòng rút |
|---|---:|---:|---:|
| Ocean Park 2 | 10.396 | 0 | 10.396 |
| Ocean Park 3 | 4.599 | 0 | 4.599 |
| Ocean Park 1 | 2.002 | 736 | 2.738 |
| Grand Park | 923 | 728 | 1.651 |
| Smart City | 0 | 70 | 70 |
| **Tổng** | **17.920** | **1.534** | **19.454** |

Lệnh ở mục 1, chạy không cờ trên bản chép DB máy thu ở M5 ngày 27/12 (bản chép sáng 27/12, đã có số của DA81 và DA80), in cùng bộ số:

| Dự án | Ô để trống | Nguồn có khai số | Lệnh rút | SQL đếm |
|---|---:|---:|---:|---:|
| Ocean Park 2 | 10.530 | 10.396 | 10.396 | 10.396 |
| Ocean Park 3 | 4.599 | 4.599 | 4.599 | 4.599 |
| Ocean Park 1 | 2.829 | 2.738 | 2.738 | 2.738 |
| Grand Park | 1.736 | 1.651 | 1.651 | 1.651 |
| Smart City | 70 | 70 | 70 | 70 |
| **Tổng** | **19.764** | **19.454** | **19.454** | **19.454** |

- Lượt chạy thử: ô mới 0, ô đổi 0, ô mất 19.454, `dong_moi 0`, chạy xong không để lại dòng nào. Ghi thật trên bản chép ra đúng bộ số này; ghi lần hai rút 0.
- Sau khi dựng lại bản chiếu trên bản chép: 0 căn giữ chỗ còn phòng ngủ; diện tích, WC, loại nhà, tập toà và tập căn không đổi. Soát diện tích danh mục: 7 nhóm toà và số phòng ngủ mới lệch (trần 30), 4 nhóm hết lệch. Lượt áp không mở hay đóng thẻ nào. Thẻ cho nhóm mới lệch chỉ mở khi có người chạy `node pipeline/scripts/dien-tich-suy-ra.mjs --doi-chieu-danh-muc --write`; chưa có mã nào tự đóng thẻ, nên thẻ đang chờ của nhóm hết lệch phải người duyệt bỏ ở `/ops/review`.
- Lượt dựng lại bản chiếu trên M5 mất khoảng 16 phút.

## 3. Sao lưu trước

```bash
mkdir -p ~/.oneinvest/sao-luu && docker exec -e PGPASSWORD=oneinvest one-invest-db pg_dump -U oneinvest -h localhost -d oneinvest -Fc -t field_assertions > ~/.oneinvest/sao-luu/da84-truoc-field-assertions.dump && ls -la ~/.oneinvest/sao-luu/da84-truoc-field-assertions.dump
```

Ghi lại số căn và số ô đang có, để so ở mục 5:

```bash
docker exec -e PGPASSWORD=oneinvest one-invest-db psql -U oneinvest -h localhost -d oneinvest -At -c "SELECT count(*), count(living_area), count(bedrooms), count(bathrooms), count(property_type) FROM registry_units"
```

## 4. Cách lùi

Thay `<run_id>` bằng `run_id` mà lượt `--ghi` in ra. Dòng đã rút không mở lại được, nên câu này chèn bản chép của đúng các dòng lượt ấy đã rút, giữ nguyên giá trị, giờ thu, nguồn và mã lượt gốc:

```bash
docker exec -e PGPASSWORD=oneinvest one-invest-db psql -U oneinvest -h localhost -d oneinvest -At -c "WITH l AS (INSERT INTO field_assertions (resource_name, subject_key, field, value, value_low, evidence_tier, method, method_version, rule_id, evidence, observed_at, changed_by, run_id) SELECT resource_name, subject_key, field, value, value_low, evidence_tier, method, method_version, rule_id, evidence, observed_at, changed_by, run_id FROM field_assertions WHERE retract_reason = 'so-giu-cho:<run_id>' ON CONFLICT DO NOTHING RETURNING 1) SELECT count(*) FROM l"
```

Số in ra phải bằng số dòng lượt ghi đã rút. Lượt dựng lại kế tiếp đưa số cũ trở lại bản chiếu; cloud nhận ở lượt `cloud-sync` ngay sau đó. Sau khi lùi, đừng chạy lại lệnh S16 bản này: nó sẽ rút lại.

- Căn đã có sẵn một dòng sống cùng giá trị thì câu bỏ qua dòng ấy, nên số in ra có thể nhỏ hơn; đó không phải lỗi lùi.
- Dòng chèn lại mang mã dòng mới. Căn có số người ghi trùng đúng giờ thu thì sau khi lùi nên mở `/ops/registry` xem lại, vì hai dòng cùng giờ xếp theo mã dòng.

## 5. Lệnh kiểm sau

```bash
docker exec -i -e PGPASSWORD=oneinvest one-invest-db psql -U oneinvest -h localhost -d oneinvest -q -At < _acceptance/bo-phong-ngu-giu-cho/probes/dem-doc-lap.sql
```

Làm ngay, khi còn giữ khoá:

- Dòng `2` in 0: không còn dòng phòng ngủ S16 nào ở căn giữ chỗ. Dòng `3` là số căn ấy còn số ở bản chiếu, về 0 sau lượt dựng lại kế tiếp.
- Lượt ghi in rút 19.454 dòng, `dong_moi 0`. Lệch quá 1% thì lùi theo mục 4 và báo.
- Chạy lại lệnh không cờ: rút 0 phát biểu, `dong_moi 0`.
- Lệnh bù xem trước (`node pipeline/scripts/thuoc-tinh-can-nguon-kho.mjs`): số ô mới, đổi, mất bằng số ghi lại ở mục 1. Bản chép sáng 27/12 có sẵn 4 ô đổi trước lượt áp này, nên 0 không phải mốc.
- Mở `/ops/registry` của Ocean Park 3 ở máy thu: cột «PN · WC» của nhà thấp tầng hiện «— · —».

Sau khi bản chiếu dựng lại, tức `cloud-sync` đã in «lam-tuoi-ban-chieu: xong»:

- Chạy lại `dem-doc-lap.sql`: dòng `3` in 0. Khác 0 thì lượt dựng lại đã bắt đầu trước lúc ghi, chờ lượt sau rồi đếm lại.
- Chạy lại câu đếm `registry_units` ở mục 3: số căn, diện tích, WC, loại nhà không giảm. Phòng ngủ giảm khoảng 4.425, ít hơn nhiều so với 19.454 dòng đã rút, vì phần lớn các căn ấy vốn không có phòng ngủ ở bản chiếu.
- Hết lượt `cloud-sync` kế tiếp thì mới xem số ở API hay cloud.
