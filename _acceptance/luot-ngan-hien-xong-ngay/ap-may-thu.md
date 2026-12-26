# Áp BT33 lượt ngắn hiện «Xong» ngay lên DB máy thu — năm thứ cho lời áp (ROADMAP §3 mục 50)

Chữ ký Cổng Bằng chứng của hồ sơ này kèm lời áp lên **DB máy thu** (`oneinvest`): bộ nạp sổ bản mới chạy một lần, rồi migration 186 (viết lại
view `job_runs`, không đổi bảng, cột hay dòng nào). **Cloud:** không có gì lên cloud.

**Kèm theo, Mạnh đã duyệt ở Cổng Phạm vi 25/12:** chạy tay lịch Đồng bộ máy chủ đúng một lần sau mục 5 để thấy màn đổi trên dữ liệu thật.
Lượt ấy ghi cloud như mọi lượt theo lịch. Không cài, gỡ hay sửa lịch nào.

**Điều kiện trước, đủ cả bốn:**

1. PR của BT33 đã gộp; checkout chính vừa kéo `main`.
2. Giữ khoá `s4` do giám sát cấp cho bước áp.
3. Áp ngay sau khi kéo. Từ lúc kéo tới lúc áp xong, lịch nạp 15 phút đã dùng mã mới trên view cũ: chạy được, lượt ngắn chỉ hiện muộn như trước.
4. Ngoài khung 22:00–23:50 giờ VN, cho cả bước áp lẫn lượt chạy tay.

Mọi lệnh chạy ở `~/dev/onehub-invest`. Đặt một lần cho cửa sổ lệnh:

```bash
export DATABASE_URL=postgres://oneinvest:oneinvest@localhost:5433/oneinvest
```

## 1. Sao lưu trước

186 không chạm dòng nào; bộ nạp mới có thể ghi lại ô dấu kết của dòng cuối mỗi lịch. Sao lưu hai bảng, tệp lùi, và ảnh chụp trạng thái từng lượt:

<!-- <<<SAO-LUU -->
```bash
mkdir -p ~/onehub-backups/db && cp db/migrations/lui/lui-186.sql ~/onehub-backups/db/lui-186.sql && docker exec -e PGPASSWORD=oneinvest one-invest-db pg_dump -U oneinvest -h localhost -t job_step_runs -t job_step_rejects -t job_runs oneinvest > ~/onehub-backups/db/truoc-bt33-$(date -u +%Y%m%dT%H%M%SZ).sql && ls -la ~/onehub-backups/db/truoc-bt33-*.sql && node _acceptance/luot-ngan-hien-xong-ngay/rang/kiem-ap.mjs chup ~/onehub-backups/db/truoc-bt33-luot.json
```
<!-- SAO-LUU>>> -->

Tệp sao lưu phải khác 0 byte. Giữ bảng số lượt nó in.

## 2. Lệnh áp

Nạp bằng bản mới TRƯỚC, view SAU. Đảo thứ tự thì một lượt Đồng bộ máy chủ đang ở bước bốn, do bản cũ ghi dấu kết sớm, hiện «Xong» khi còn chạy.

<!-- <<<AP -->
```bash
node pipeline/so-luot-chay/nap.mjs && docker exec -i -e PGPASSWORD=oneinvest one-invest-db psql -U oneinvest -h localhost -d oneinvest -v ON_ERROR_STOP=1 < db/migrations/186_luot_ngan_hien_xong_ngay.sql
```
<!-- AP>>> -->

Bộ nạp thoát khác 0 thì migration không chạy: DỪNG và báo dòng nó in.

## 3. Số chạy thử

Đo 25/12/2026 trên M5, hai cụm PostGIS dùng một lần: bộ nạp cũ với view 182, bộ nạp mới với view 186, cùng bản chép nhật ký đã che của BT6 (chép
23/12, bảy mục). 30.267 dòng, 0 dòng đổi mã lượt; 3.925 lượt, 0 lượt đổi trạng thái. Số lượt dưới đây bằng số của một bộ đếm viết riêng.

| Mục | Dòng | ok | failed | incomplete | open |
|---|---|---|---|---|---|
| s06-ngay | 360 | 72 | 0 | 0 | 0 |
| cloud-sync | 17.244 | 1.366 | 203 | 1 | 0 |
| s03-nap-15phut | 11.962 | 2.009 | 26 | 3 | 0 |
| s03-nap-dem | 272 | 31 | 2 | 2 | 0 |
| s03-nap-dem/doc-gop | 67 | 31 | 2 | 1 | 0 |
| nap-s05 | 329 | 62 | 1 | 80 | 0 |
| so-luot-chay | 33 | 33 | 0 | 0 | 0 |

Lần nạp đầu của bản chép 8,5 giây, nạp lại 0,3 giây và thêm 0 dòng. Lượt bốn bước không có trong bản chép; đo bằng nhật ký do chính `scripts/cloud-sync.sh` in. Trên
DB máy thu, áp chỉ được đổi lượt đang «open» ở lượt ngắn mới nhất; mọi lượt khác giữ nguyên.

## 4. Cách lùi

Chạy khi Mạnh gõ lời lùi. View TRƯỚC, bằng lệnh dưới; sau đó mới lùi mã ở `main` và kéo về. Đảo thứ tự thì gặp đúng ca nêu ở mục 2.

<!-- <<<LUI -->
```bash
docker exec -i -e PGPASSWORD=oneinvest one-invest-db psql -U oneinvest -h localhost -d oneinvest -v ON_ERROR_STOP=1 < ~/onehub-backups/db/lui-186.sql
```
<!-- LUI>>> -->

Mọi dòng ở lại. Áp lại 186 lúc nào cũng được.

## 5. Lệnh kiểm sau

<!-- <<<KIEM -->
```bash
node pipeline/so-luot-chay/nap.mjs && node pipeline/so-luot-chay/nap.mjs --kiem && node _acceptance/luot-ngan-hien-xong-ngay/rang/kiem-ap.mjs so ~/onehub-backups/db/truoc-bt33-luot.json
```
<!-- KIEM>>> -->

`--kiem` in 100% hoặc «chờ nạp» ở mọi mục. Dòng cuối phải là «lệch 0 … dấu kết không có căn cứ 0», thoát 0. Lệch thì DỪNG và báo, không tự sửa cho khớp.

Sau đó chạy tay lịch Đồng bộ máy chủ một lần, đợi nó xong, nạp sổ, rồi mở `/ops/collections#luot-chay` ở máy thu: hàng Đồng bộ máy chủ phải là «Xong» ngay ở lần nạp
kế tiếp, kèm số bước đã chạy khi lượt ngắn. Chụp hai ảnh, che email.
