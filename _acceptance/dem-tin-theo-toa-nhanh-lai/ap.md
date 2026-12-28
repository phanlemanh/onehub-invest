# Hồ sơ áp — dem-tin-theo-toa-nhanh-lai (HT108 đếm tin theo toà chạy nhanh lại)

Chỉ máy thu (`oneinvest`, container `one-invest-db`). **Không câu nào chạm cloud, không đổi dòng dữ liệu nào**: migration 190 thay thân một view tính, giữ tên view, tên cột, kiểu cột.
Áp SAU khi PR gộp và đã kéo `main` về checkout chính, dưới khoá `s4` ngắn, ngoài giờ lượt làm tươi bản chiếu. Kéo mã trước khi áp không hỏng gì: mã gọi view theo tên.

Đặt sẵn, dùng cho mọi lệnh dưới:

```bash
Q=(docker exec -i -e PGPASSWORD=oneinvest one-invest-db psql -h localhost -U oneinvest -d oneinvest -v ON_ERROR_STOP=1)
```

## 1. Sao lưu trước

```bash
mkdir -p ~/onehub-backups/db && T=~/onehub-backups/db/truoc-ht108-$(date -u +%Y%m%dT%H%M%SZ).sql && "${Q[@]}" -At -c "SELECT pg_get_viewdef('v_chieu_listing_counts'::regclass, true); SELECT obj_description('v_chieu_listing_counts'::regclass)" > "$T" && wc -l "$T"
```

Tệp phải có thân câu cũ (có chữ `registry_buildings rb`) và một dòng chú thích. Rỗng thì dừng.

## 2. Số chạy thử

Đo 28/12, 12:48 tới 13:06, trên bản chép DB máy thu ở M5 (riêng dòng cuối trên cụm trống dựng từ migration). Tải máy 1 phút từ 2,9 tới 4,0, có một lượt chấm của việc khác
chạy cùng.

| Số | Giá trị |
|---|---|
| Toà lệch giữa câu cũ và câu mới | 0 trên 152 toà, cả hai chiều |
| Đọc câu mới, lần chậm nhất trong ba | 1,6 giây; đọc riêng ba toà 1,4 giây |
| Một lượt làm tươi, câu cũ → câu mới | 919,7 giây → 5,6 giây (giảm 99%); số dòng bốn bảng không đổi |
| Áp hai lần rồi lùi | lần hai không lỗi, lùi về đúng thân và chú thích cũ, 130 bảng không đổi dòng nào |

## 3. Lệnh áp

```bash
cd ~/dev/onehub-invest && git log -1 --format='%H %s' && test -f db/migrations/190_dem_tin_theo_toa_nhanh.sql && "${Q[@]}" -1 -c "SET LOCAL lock_timeout = '5s'" -f - < db/migrations/190_dem_tin_theo_toa_nhanh.sql
```

Một giao dịch. Lượt làm tươi đang chạy giữ view thì lệnh dừng sau 5 giây với «lock timeout», không đổi gì và không chặn lượt ấy; đợi lượt xong rồi chạy lại.

## 4. Kiểm ngay sau khi áp

```bash
"${Q[@]}" -c '\timing on' -c "WITH m AS (SELECT * FROM v_chieu_listing_counts), c AS (SELECT building_key, active_listing_count FROM registry_building_listing_counts) SELECT (SELECT count(*) FROM m) AS toa_moi, (SELECT count(*) FROM c) AS toa_bang_chieu, (SELECT count(*) FROM m FULL JOIN c USING (building_key) WHERE m.active_listing_count IS DISTINCT FROM c.active_listing_count) AS lech"
```

Phải xong trong 10 giây. Bảng chiếu là số của lượt làm tươi trước, cũ tới 20 giờ, nên lệch vài toà do tin mới là bình thường. Quá 10 giây, hay số toà lệch hơn một phần mười số
toà, thì lùi và báo giám sát.

Có toà lệch thì đếm lại đúng các toà ấy bằng câu cũ, phải ra 0 dòng:

```bash
"${Q[@]}" -c "WITH m AS MATERIALIZED (SELECT * FROM v_chieu_listing_counts), l AS MATERIALIZED (SELECT building_key, m.active_listing_count AS moi FROM m FULL JOIN registry_building_listing_counts c USING (building_key) WHERE m.active_listing_count IS DISTINCT FROM c.active_listing_count), cu AS (SELECT ob.building_key, count(DISTINCT ob.offer_id)::int AS so FROM offer_building ob JOIN sale_offers o ON o.offer_id = ob.offer_id WHERE ob.muc = 'toa' AND ob.status = 'gan' AND o.offer_status = 'active' GROUP BY 1) SELECT l.*, cu.so AS cu FROM l LEFT JOIN cu USING (building_key) WHERE l.moi IS DISTINCT FROM cu.so AND l.building_key IN (SELECT building_key FROM registry_buildings)"
```

## 5. Kiểm sau lượt làm tươi kế

Đọc nhật ký của `lam-tuoi-ban-chieu`: số giây mới đặt cạnh số cũ 877–1.078 giây. Giảm dưới 80% thì dừng và báo giám sát.

## 6. Cách lùi

```bash
cd ~/dev/onehub-invest && "${Q[@]}" -f - < db/migrations/lui/lui-190.sql
```

Tệp có sẵn một giao dịch và `lock_timeout` 5 giây. Xong thì chạy lại câu của mục 1 và so với tệp sao lưu: phải giống nhau. Hoàn lại PR sau đó; cột thêm vào lược đồ mẫu của
data-api không nằm trên DB nào đang chạy nên không cần lùi riêng.
