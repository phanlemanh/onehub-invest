# Hồ sơ áp — dem-tin-theo-toa-nhanh-lai (HT108 đếm tin theo toà chạy nhanh lại)

Chỉ máy thu (`oneinvest`, container `one-invest-db`). **Không câu nào chạm cloud, không đổi dòng dữ liệu nào**: migration 190 thay thân một view tính, giữ tên view, tên cột, kiểu cột.
Áp SAU khi PR gộp và đã kéo `main` về checkout chính, dưới khoá `s4` ngắn, tránh lúc lượt làm tươi bản chiếu đang chạy. Kéo mã trước khi áp không hỏng gì: mã gọi view theo tên.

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

Đo 28/12, 12:48 tới 13:23, trên bản chép DB máy thu ở M5 (riêng dòng cuối trên cụm trống dựng từ migration). Tải máy 1 phút từ 2,9 tới 6,9, có một lượt chấm của việc khác
chạy cùng.

| Số | Giá trị |
|---|---|
| Toà lệch giữa câu cũ và câu mới | 0 trên 152 toà, cả hai chiều |
| Đọc câu mới, lần chậm nhất trong ba | 1,6 giây; đọc riêng ba toà 1,4 giây |
| Một lượt làm tươi, câu cũ → câu mới | 919,7 giây → 5,6 giây (giảm 99%); số dòng bốn bảng không đổi |
| Lệnh kiểm mục 4 | `lech` 0, `khac_bang_chieu` 5, xong trong 4,6 giây; cấy sai một toà thì ra 1 |
| Trọn bộ kiểm data-api sau khi áp | 237 ca đạt, 0 hỏng, 5 ca bỏ qua đã khai, 16 phút |
| Áp hai lần rồi lùi | lần hai không lỗi, lùi về đúng thân và chú thích cũ, 130 bảng không đổi dòng nào |

## 3. Lệnh áp

Xem lượt làm tươi gần nhất. Lượt kế chạy ở lần đồng bộ đầu tiên sau khi `lam_luc` quá 20 giờ; sắp tới giờ ấy thì đợi nó xong:

```bash
"${Q[@]}" -c "SELECT lam_luc, giay, now() - lam_luc AS tuoi FROM danh_ba_chieu_phien"
```

Áp:

```bash
cd ~/dev/onehub-invest && git log -1 --format='%H %s' && test -f db/migrations/190_dem_tin_theo_toa_nhanh.sql && "${Q[@]}" -1 -c "SET LOCAL lock_timeout = '5s'" -f - < db/migrations/190_dem_tin_theo_toa_nhanh.sql
```

Một giao dịch. Lượt làm tươi đang chạy giữ view thì lệnh dừng sau 5 giây với «lock timeout», không đổi gì và không chặn lượt ấy; đợi lượt xong rồi chạy lại.

## 4. Kiểm ngay sau khi áp

Đọc câu mới, phải xong trong 10 giây:

```bash
"${Q[@]}" -c '\timing on' -c "SELECT count(*) AS toa FROM v_chieu_listing_counts"
```

So câu mới với nguyên văn câu cũ, cột `lech` phải bằng 0:

```bash
"${Q[@]}" -f - < ~/dev/onehub-invest/_acceptance/dem-tin-theo-toa-nhanh-lai/rang/kiem-sau-ap.sql
```

Quá 10 giây, hay `lech` khác 0, thì lùi theo mục 6 và báo giám sát. Cột `khac_bang_chieu` chỉ để biết, không phải lý do lùi: bảng chiếu là số của lượt làm tươi trước, cũ tới
20 giờ, nên nhiều toà có thể khác vì tin mới.

## 5. Kiểm sau lượt làm tươi kế

Đọc nhật ký của `lam-tuoi-ban-chieu`: số giây mới đặt cạnh số cũ 877–1.078 giây. Giảm dưới 80% thì dừng và báo giám sát.

## 6. Cách lùi

```bash
cd ~/dev/onehub-invest && "${Q[@]}" -f - < db/migrations/lui/lui-190.sql
```

Tệp có sẵn một giao dịch và `lock_timeout` 5 giây. Xong thì chạy lại câu của mục 1 và so với tệp sao lưu: phải giống nhau. Hoàn lại PR sau đó; cột thêm vào lược đồ mẫu của
data-api không nằm trên DB nào đang chạy nên không cần lùi riêng.
