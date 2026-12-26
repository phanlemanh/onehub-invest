# Tờ áp — DA80 thuộc tính căn lấy lần thu mới nhất của từng mã

Chạy sau khi hồ sơ đã ký và PR đã gộp, từ checkout chính ở `main`, trên DB máy thu, sau khi DA77 đã áp (đã áp 24/12). Không migration, không DDL cloud, không khởi động lại dịch vụ. Giữ khoá `s4` của Mac mini (slug
`ap-thuoc-tinh-can-theo-tung-ma`) suốt từ mục 1 tới hết mục 5. Mất khoá giữa chừng thì dừng, không ghi. Lượt này chỉ thêm số bù của S08 ở máy thu; số bù không lên cloud.

Ô «Chưa vào danh bạ» của trang đổi ngay khi app máy thu chạy bản mới, không cần lệnh nào ở đây.

## 1. Lệnh áp

Sao lưu theo mục 3 trước. Rồi chạy xem trước, chỉ đọc, và so bảng «Ô DỰ TÍNH NẾU GHI» với mục 2:

```bash
node pipeline/scripts/thuoc-tinh-can-nguon-kho.mjs
```

Khớp thì ghi, và chép lại mã lượt `ttnk-…` ở dòng cuối vì cách lùi cần nó:

```bash
node pipeline/scripts/thuoc-tinh-can-nguon-kho.mjs --ghi --db-that --du-kien-moi 67 --du-kien-doi 0 --du-kien-mat 0
```

**Luật khai số dự kiến** (cho cả lệnh S16 và lệnh bù, mọi hồ sơ về sau):

1. Số khai lấy từ tờ áp của hồ sơ **đã ký**, không chép từ lượt xem trước vừa chạy. Chép từ lượt xem trước thì phép so luôn khớp và không chặn được gì.
2. Trước khi ghi, so bảng «dự án × trường» của lượt xem trước với bảng ở mục 2. Tổng khớp mà một dòng lệch quá 1% hay 5 ô thì dừng: lệnh chỉ so tổng, không tự thấy chỗ này.
3. Lệch thì không tự sửa số cho khớp. Báo giám sát kèm hai bảng.
4. Không khai thì lệnh chỉ cho tối đa 100 ô mới và 100 ô đổi hay mất.

## 2. Số chạy thử

Đo ngày 25/12 trên bản chép DB máy thu ở M5 chụp 03:15 cùng ngày, đã có lượt áp của DA77 (`probes/may-thu.sh`). Lần thu mới nhất lúc đo: S08 19/12, S16 27/11.

| Dự án | Trường | Ô mới | Ô đổi | Ô mất |
|---|---|---:|---:|---:|
| Grand Park | phòng ngủ | 17 | 0 | 0 |
| Ocean Park 2 | sàn | 25 | 0 | 0 |
| Ocean Park 2 | đất | 25 | 0 | 0 |
| **Tổng, 42 căn** | | **67** | **0** | **0** |

Sáu mươi bảy ô này là số của 42 căn đã rời bảng hàng S08, thấy lần cuối từ 24/10 tới 12/12. Mọi số trên bằng câu đếm SQL viết riêng (`probes/dem-bu.sql`). `--ghi` mất khoảng 4 giây, thêm 67 dòng, rút 0; ghi lần hai thêm 0,
rút 0; lùi rồi ghi lại ra đúng số cũ. Bản chiếu lên cloud, giá chủ đầu tư không đổi; nhóm lệch của phần soát diện tích danh mục giữ 33.

Máy thu có lần thu S08 mới hơn thì số sẽ khác; vượt biên thì dừng theo luật 3 ở mục 1.

## 3. Sao lưu trước

```bash
mkdir -p ~/.oneinvest/sao-luu && docker exec -e PGPASSWORD=oneinvest one-invest-db pg_dump -U oneinvest -h localhost -d oneinvest -Fc -t field_assertions > ~/.oneinvest/sao-luu/da80-truoc-field-assertions.dump && ls -la ~/.oneinvest/sao-luu/da80-truoc-field-assertions.dump
```

Ghi lại số phát biểu bù đang sống, để so ở mục 5:

```bash
docker exec -e PGPASSWORD=oneinvest one-invest-db psql -U oneinvest -h localhost -d oneinvest -At -c "SELECT rule_id, count(*), count(DISTINCT subject_key) FROM field_assertions WHERE rule_id IN ('ttc-s08', 'ttc-s10') AND retracted_at IS NULL GROUP BY 1"
```

## 4. Cách lùi

Lùi theo mã lượt mà lệnh in ra, không dùng `--rut S08`: lệnh ấy rút cả các dòng DA77 đã ghi. Thay `<lượt>` bằng mã `ttnk-…`:

```bash
docker exec -e PGPASSWORD=oneinvest one-invest-db psql -U oneinvest -h localhost -d oneinvest -At -c "WITH l AS (UPDATE field_assertions SET retracted_at = clock_timestamp(), retract_reason = 'lui-tay' WHERE run_id = '<lượt>' AND rule_id IN ('ttc-s08', 'ttc-s10') AND retracted_at IS NULL RETURNING 1) SELECT count(*) FROM l"
```

Số in ra phải bằng số dòng lượt ấy đã thêm. Câu lùi không dựng lại dòng mà lượt chạy đã rút, nên lượt áp đầu có ô đổi hay ô mất khác 0 thì không ghi, báo giám sát.

## 5. Lệnh kiểm sau

```bash
docker exec -e PGPASSWORD=oneinvest one-invest-db psql -U oneinvest -h localhost -d oneinvest -At -c "SELECT field, count(DISTINCT subject_key) FROM field_assertions WHERE run_id = '<lượt>' AND retracted_at IS NULL GROUP BY 1 ORDER BY 1; SELECT 'ngoài bảng', count(*) FROM field_assertions WHERE rule_id IN ('ttc-s08', 'ttc-s10') AND retract_reason = 'khong-con-can-cu' AND retracted_at > now() - interval '1 hour'"
```

- Số ô theo trường đúng bảng ở mục 2; dòng «ngoài bảng» in 0.
- Chạy lại lệnh xem trước: 0 ô mới, 0 ô đổi, 0 ô mất, «cần thêm 0, rút 0».
- Số bù không vào bản chiếu lên cloud. Câu sau phải in `0`:

```bash
docker exec -e PGPASSWORD=oneinvest one-invest-db psql -U oneinvest -h localhost -d oneinvest -At -c "SELECT count(*) FROM (SELECT DISTINCT subject_key, field, value FROM field_assertions WHERE rule_id LIKE 'ttc-%' AND retracted_at IS NULL) f JOIN v_chieu_units u ON u.unit_key = f.subject_key WHERE to_jsonb(u) ->> f.field IS NOT NULL"
```

- Mở `/ops/registry` ở máy thu: ô «Chưa vào danh bạ» của Ocean Park 1 là 821, Ocean Park 3 là 1.262 nếu chưa có lần thu S16 mới.

## 6. Khi nào được chạy lại

- Lời cấm `--ghi` lần hai trong tờ áp của DA77 hết hiệu lực khi hàng này đã gộp.
- Mỗi lần chạy: xem trước, so bảng, rồi mới ghi. Có dòng rút mang `khong-con-can-cu` thì báo giám sát.
- S10: dự án đầu tiên được nối thì đo lại cách đọc theo từng mã trước khi ghi.
- Lượt áp của DA81 mà chạy sau khi hàng này gộp thì lệnh S16 đòi số dự kiến, vì lượt ấy vượt mức 100 ô: thêm `--du-kien-moi 12311 --du-kien-doi 0 --du-kien-mat 0` vào lệnh ghi ở mục 1 của tờ áp DA81.
  Đó vẫn là 12.482 dòng, 3.046 căn và 2.258 ô để trống mà hồ sơ DA81 đã ký (căn hai hướng có hai dòng cho một ô). Lệnh bản mới mất khoảng 26 giây thay vì 3 giây.
