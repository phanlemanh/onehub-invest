# Áp BT35 thêm bước cuối, giữ lượt cũ lên máy thu — năm thứ cho lời áp (ROADMAP §3 mục 50)

Chữ ký Cổng Bằng chứng của hồ sơ này kèm lời áp lên **DB máy thu** (`oneinvest`): bộ nạp sổ lượt chạy đổi sang bản mới. Không migration, không
cài hay sửa lịch nào, không khởi động lại dịch vụ, không gì lên cloud. Không lượt nào phải đổi trạng thái khi áp.

**Kéo mã chính là áp:** lịch nạp sổ chạy 15 phút một lần từ checkout chính, nên bản mới chạy ngay ở lần nạp đầu tiên sau khi kéo.

**Điều kiện trước, đủ cả ba:**

1. PR của BT35 đã gộp, và checkout chính CHƯA kéo: mục 1 phải xong trước lần kéo.
2. Giữ khoá `s4` của Mac mini do giám sát cấp cho bước áp (`ap-them-buoc-cuoi-khong-hong-luot-cu`), từ mục 1 tới hết mục 5.
3. Ngoài khung 22:00–23:50 giờ VN và ngoài lượt chép trọn 03:00.

Mọi lệnh chạy ở `~/dev/onehub-invest`. Đặt một lần cho cửa sổ lệnh:

```bash
export DATABASE_URL=postgres://oneinvest:oneinvest@localhost:5433/oneinvest
```

## 1. Sao lưu trước

Bộ nạp chỉ có thể thêm dòng, hoặc bật ô dấu kết ở dòng cuối của lượt mới nhất mỗi lịch. Sao lưu hai bảng sổ và chụp trạng thái từng lượt:

<!-- <<<SAO-LUU -->
```bash
mkdir -p ~/onehub-backups/db && docker exec -e PGPASSWORD=oneinvest one-invest-db pg_dump -U oneinvest -h localhost -t job_step_runs -t job_step_rejects oneinvest > ~/onehub-backups/db/truoc-bt35-$(date -u +%Y%m%dT%H%M%SZ).sql && ls -la ~/onehub-backups/db/truoc-bt35-*.sql && node _acceptance/luot-ngan-hien-xong-ngay/rang/kiem-ap.mjs chup ~/onehub-backups/db/truoc-bt35-luot.json
```
<!-- SAO-LUU>>> -->

Tệp sao lưu phải khác 0 byte. Giữ bảng số lượt nó in.

## 2. Lệnh áp

<!-- <<<AP -->
```bash
git -C ~/dev/onehub-invest pull --ff-only origin main && node pipeline/so-luot-chay/nap.mjs
```
<!-- AP>>> -->

## 3. Số chạy thử

| Đo ở đâu | Khi nào | Cỡ | Kết quả với khai báo hôm nay |
|---|---|---|---|
| M5, Postgres dùng một lần, mã cũ và mã mới trên cùng bản chép nhật ký bảy mục (E4) | lượt chấm 28/12 | 30.267 dòng, 3.925 lượt | 0 dòng đổi mã lượt, 0 lượt đổi trạng thái |
| Máy thu, chỉ đọc tệp nhật ký, không DB (`probes/do-ma-moi.mjs`) | 28/12 lúc 01:44 | 13 mục, 5.377 lượt | 0 dòng khác mã cũ |

## 4. Cách lùi

Hoàn lại commit gộp trên `main` bằng một PR, rồi kéo về. Không phải trả lại dòng nào trong DB: ô dấu kết do bản mới ghi chỉ có khi một lịch khai thêm bước cuối. Nếu lúc lùi đã có lịch khai như thế thì
các lượt đã «Xong» vẫn giữ, vì view đọc ô ấy. Bản sao lưu ở mục 1 chỉ dùng khi mục 5 lệch, và khôi phục cần lời riêng của Mạnh.

## 5. Lệnh kiểm sau

<!-- <<<KIEM -->
```bash
node pipeline/so-luot-chay/nap.mjs; node pipeline/so-luot-chay/nap.mjs --kiem; node _acceptance/luot-ngan-hien-xong-ngay/rang/kiem-ap.mjs so ~/onehub-backups/db/truoc-bt35-luot.json
```
<!-- KIEM>>> -->

Đạt khi dòng cuối là «lệch 0 … dấu kết không có căn cứ 0», và `--kiem` in 100% hoặc chỉ thiếu dòng «chờ nạp» ở mọi lịch đã có dòng. `--kiem` hôm nay thoát 1 vì hai lịch `s09-danh-ba`, `s10-bang-hang` chưa có dòng
nào để so; mã thoát ấy không tính là lệch. Lượt đang chạy lúc chụp được đổi trạng thái. Lệch thật thì DỪNG và báo, không tự sửa cho khớp.
