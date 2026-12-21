# Áp lên máy thu — thuoc-van-hanh-nguon-kho (NK2)

**Gộp chính là áp.** Không migration, không plist mới, không cloud. Sau khi PR vào `main` và checkout chính kéo về, bước nguồn kho tự
chạy ở cuối `pipeline/do-lam-giau.mjs --write` trong job đo (hôm nay là phần bước đo của `scripts/cloud-sync.sh`; `cloud-sync-do.sh`
gọi cùng lệnh khi plist của nó được nạp). Bước chỉ ghi bảng `dq_check_results`, tên kiểm `kho-luot-thu`. Dòng lên cloud ở lượt
`sync-cloud` kế qua đường có sẵn; vòng này không sửa đường ấy.

Làm theo thứ tự: mục 3 (sao lưu) TRƯỚC khi kéo `main`, rồi mục 1, rồi mục 5.

## 1. Lệnh áp

```bash
git -C ~/dev/onehub-invest pull --ff-only origin main
```

Không chạy tay bước đo; lượt job kế tự ghi. Muốn có số ngay thì chờ lượt job, không gọi `--write` chồng lên job đang chạy.

## 2. Số chạy thử

Đo trên bản chép DB máy thu, lần mới nhất 2026-12-21T15:53:34Z ở commit `6d0e8d053` (`probes/may-thu.mjs` của E13 lượt chấm 5, câu đếm độc lập:
khớp hết). Bước ghi 12 dòng, một dòng mỗi nguồn họ kho:

| Trạng thái | Nguồn | Số mong đợi |
|---|---|---|
| `warn` | S08 | chưa khai bảng nạp |
| `pass` | S07 · S09 · S10 · S16 | tổng 13.073 · 34.707 · 600.415 · 294.120 |
| `skip` | S04, S11–S15, S17 | không đo, 0 dòng |

Không nguồn nào `fail`. S10 từng `fail` (co rút 41,0%) ở các lần đo trước 21/12 và ở bản chép cũ hơn trên M5 (E12 cùng lượt); lần thu 2026-12-21T02:58:40Z
(115.926 dòng) đưa nó về `pass`.

Số đổi khi có lần thu mới sau giờ trên. Lệch vì có lần thu mới là đúng; lệch số thẻ, hay lệch khi không có lần thu mới, thì dừng và báo giám sát.

## 3. Sao lưu trước

Bước chỉ xoá rồi ghi lại dòng `kho-luot-thu` của chính ngày đang đo; tên kiểm này chưa từng có trong bảng. Chụp bảng số đo để so và để lùi:

```bash
mkdir -p ~/onehub-backups/db && (umask 077; docker exec -e PGPASSWORD=oneinvest one-invest-db pg_dump -U oneinvest -h localhost -d oneinvest -t dq_check_results --data-only -Fc > ~/onehub-backups/db/dq_check_results-truoc-nk2-$(date -u +%Y%m%dT%H%M%SZ).dump)
```

```bash
docker exec -e PGPASSWORD=oneinvest one-invest-db psql -U oneinvest -h localhost -d oneinvest -Atc "SELECT count(*) FROM dq_check_results WHERE check_name = 'kho-luot-thu'"
```

Mong đợi `0`. Khác 0 thì dừng và báo giám sát.

## 4. Cách lùi

Hoàn lại PR bằng một PR revert rồi kéo `main`: bước thôi chạy, khối «Nguồn kho» biến khỏi trang. Dòng `kho-luot-thu` đã ghi là số đo, để nguyên;
không màn nào khác hiện nó và báo cáo ngày không đếm nó. Xoá các dòng ấy là xoá dữ liệu, cần lời riêng của Mạnh.

## 5. Lệnh kiểm sau

Sau lượt job đo kế:

```bash
docker exec -e PGPASSWORD=oneinvest one-invest-db psql -U oneinvest -h localhost -d oneinvest -c "SELECT entity, status, detail::jsonb->>'tong_dong' AS tong, detail::jsonb->'lan_gan'->>'dong' AS lan_gan, checked_at FROM dq_check_results WHERE check_name = 'kho-luot-thu' ORDER BY checked_at DESC, entity LIMIT 12"
```

```bash
/usr/bin/grep -E "nguon-kho|JOB WARN \[nguon-kho\]" ~/dev/onehub-invest/pipeline/logs/cloud-sync.log | tail -3
```

Đạt khi: đúng 12 dòng của hôm nay, trạng thái và tổng khớp mục 2 (trừ nguồn có lần thu mới); nhật ký có dòng `nguon-kho <ngày>: …`, không có
`JOB WARN [nguon-kho]`; các dòng `do3-*` của hôm nay vẫn có. Rồi mở `/ops/collections` ở máy thu và ở cloud: 12 thẻ, cùng số.
