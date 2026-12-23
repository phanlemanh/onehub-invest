# Áp lên máy thu — so-nguon-s11-s08-dung-trang-thai (HT11 thẻ S08 có số thật)

Áp sau khi PR vào `main` và checkout chính đã kéo về. Một migration sửa dữ liệu hai dòng của `source_registry`; không đổi cột, không plist,
không cloud. Làm theo thứ tự: mục 1 (hai bước chặn) → mục 3 (sao lưu) → mục 2 (lệnh áp) → mục 6 (kiểm sau).

## 1. Hai bước chặn

1. Hỏi giám sát: Mạnh có lời mới về việc thu lại S07 không. Có thì dừng, không áp.
2. Chữ S08 trên sổ còn đúng bản đã duyệt, và S07 chưa ai bật lại:

```bash
docker exec -e PGPASSWORD=oneinvest one-invest-db psql -U oneinvest -h localhost -d oneinvest -Atc "SELECT code, status, md5(coalesce(reason, '')), md5(coalesce(note, '')), cardinality(stg_tables) FROM source_registry WHERE code IN ('S07', 'S08') ORDER BY code"
```

Mong đợi S08: `active`, hai md5 cùng là `7e091393ee68f6ed3a927ed1d19e99ac`, 0 bảng. S07: `active`, 3 bảng. Lệch thì dừng và báo giám sát.

## 2. Lệnh áp

```bash
docker exec -i -e PGPASSWORD=oneinvest one-invest-db psql -U oneinvest -h localhost -d oneinvest -v ON_ERROR_STOP=1 -1 < ~/dev/onehub-invest/db/migrations/179_so_nguon_s08_s07.sql
```

## 3. Sao lưu trước

Bảng mang tên nguồn thật (tầng A): tệp chỉ ở máy thu, quyền 600.

```bash
mkdir -p ~/onehub-backups/db && (umask 077; docker exec -e PGPASSWORD=oneinvest one-invest-db pg_dump -U oneinvest -h localhost -d oneinvest -t source_registry -Fc > ~/onehub-backups/db/source_registry-truoc-179-$(date -u +%Y%m%dT%H%M%SZ).dump)
```

## 4. Số chạy thử

Đo 2026-12-22T04:43Z trên bản chép DB máy thu ở M5 (`probes/ban-chep.sh the-s08`, `ba-o`, `do-tuoi`; bản chép có bản thu S08 mới nhất
2026-12-20T00:10:31Z). Máy thu có bản thu mới hơn thì số lần thu và tổng dòng của S08 lớn hơn; hàng còn lại phải khớp.

| Ô | Trước 179 | Sau 179 |
|---|---|---|
| Thẻ S08 | «chưa khai bảng nạp», 0 lần thu, 0 dòng | đạt, 9 lần thu, lần gần nhất 21.821 dòng (lần trước 22.073), tổng 188.830 |
| Thẻ S07 | đạt, 129 lần thu, tổng 13.073 | không chấm (tạm dừng); số lần thu và tổng giữ nguyên |
| Thẻ mười nguồn kho còn lại | — | không đổi |
| Ô của `source_registry` | — | 6 trên 289 ô đổi: S08 `stg_tables`, `reason`, `note`; S07 `status`, `reason`, `resume_when` |
| Hàng độ tươi (hai bản) | 13 | 12, bớt S07/vn |
| Mục quá hạn trong báo cáo ngày | 8 | 7, bớt S07/vn |
| Sau `lui-179.sql` | — | lệch 0 ô so với trước 179 |

Lượt chấm vòng 1 (2026-12-22, bản chép cùng máy, `evidence-report.md`) ra cùng số ở mọi hàng, trừ một hàng phụ thuộc giờ đo: mục quá hạn trong báo cáo
ngày là 9 trước và 8 sau, vì có thêm một nguồn khác quá hạn. Khi áp, so phần bớt (đúng một mục S07/vn), không so số tuyệt đối.

## 5. Cách lùi

```bash
docker exec -i -e PGPASSWORD=oneinvest one-invest-db psql -U oneinvest -h localhost -d oneinvest -v ON_ERROR_STOP=1 -1 < ~/dev/onehub-invest/db/migrations/lui/lui-179.sql
```

Tệp lùi chỉ trả ô còn đúng giá trị 179 đã ghi; ô người vận hành sửa sau khi áp thì giữ. Chỉ muốn thu lại S07 thì dùng nút «Bật lại» trên `/ops/collections`,
và chỉ khi Mạnh có lời.

## 6. Lệnh kiểm sau

Ngay sau khi áp:

```bash
docker exec -e PGPASSWORD=oneinvest one-invest-db psql -U oneinvest -h localhost -d oneinvest -xc "SELECT code, status, stg_tables, cadence_hours, reason, resume_when, note FROM source_registry WHERE code IN ('S07', 'S08') ORDER BY code"
```

```bash
cd ~/dev/onehub-invest && env -u WEBHOOK_URL node scripts/check-freshness.mjs 2>&1 | /usr/bin/grep -cE "^S(07|11)"
```

Mong đợi: S08 khai hai bảng, `reason` rỗng, `note` câu mới; S07 `paused`, nhịp 48, ba bảng giữ nguyên; lệnh thứ hai in `0`.
`check-freshness` vẫn có thể thoát 1 vì nguồn khác quá hạn thật.

Sau lượt job đo kế:

```bash
docker exec -e PGPASSWORD=oneinvest one-invest-db psql -U oneinvest -h localhost -d oneinvest -c "SELECT DISTINCT ON (entity) entity, status, detail::jsonb->>'tong_dong' AS tong, detail::jsonb->'lan_gan'->>'dong' AS lan_gan, detail::jsonb->'canh_bao' AS canh_bao, checked_at FROM dq_check_results WHERE check_name = 'kho-luot-thu' AND entity IN ('S07', 'S08') ORDER BY entity, checked_at DESC"
```

Đạt khi S08 hết cảnh báo `chua-khai-bang-nap` và có số khớp mục 4 (trừ khi có lần thu mới), S07 là `skip` mà vẫn còn lần thu cuối và tổng dòng. Mở
`/ops/collections`: thẻ S08 có số, thẻ S07 «Tạm dừng». Lần thu S08 sau giảm quá 5% thì thẻ đỏ: đó là thước báo đúng, không phải lỗi của lần áp.
