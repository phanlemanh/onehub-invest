# Áp lên máy thu — bieu-do-chuan-dau-ra-theo-ngay (BT34)

Không migration, không plist, không câu lệnh nào trên cloud. Hai phần: trang mới lên theo bản triển khai của app, và **một lần ghi** số thu cũ vào
`dq_check_results` trên máy thu (mỗi nguồn đang thu một dòng). Điều kiện trước: C2 đã ở `main` và đã ghi ít nhất một ngày.

Thứ tự: mục 3 (sao lưu), mục 1, mục 5. Khi ghi cần khoá `s4`.

## 1. Lệnh áp

```bash
git -C ~/dev/onehub-invest pull --ff-only origin main
```

```bash
node ~/dev/onehub-invest/scripts/so-thu-cu.mjs --thu
```

So số dòng và số ngày với mục 2; khớp thì ghi:

```bash
node ~/dev/onehub-invest/scripts/so-thu-cu.mjs
```

Chạy lại bao nhiêu lần cũng vẫn một dòng mỗi nguồn. C2 lỡ ngày nào thì chạy lại lệnh này để lấp cột của ngày ấy.

## 2. Số chạy thử

Lượt chấm E10 lúc 21:19 ngày 29/12 trên máy thu, chế độ `--thu`, không ghi gì: sẽ ghi **7 dòng**, mỗi nguồn đang thu một dòng.

| Nguồn | Số ngày | Từ ngày | Ngày có bản | Số mục | Bản không đọc được |
|---|---|---|---|---|---|
| S01 | 60 | 30/10 | 60 | 4.788 | 0 |
| S02 | 60 | để trong máy | để trong máy | để trong máy | để trong máy |
| S03 | 60 | 30/10 | 60 | 588.837 | 0 |
| S06 | 60 | 30/10 | 60 | 5.340.406 | 0 |
| S08 | 58 | 01/11 | 9 | 193.266 | 0 |
| S09 | 46 | 13/11 | 11 | 37.481 | 0 |
| S10 | 49 | 10/11 | 8 | 2.428 | 0 |

Lệch số nguồn thì dừng và báo giám sát. Số mục đổi nhẹ theo ngày chạy là bình thường vì khoảng 60 ngày trượt theo ngày.

## 3. Sao lưu trước

Lệnh chỉ xoá rồi ghi lại dòng của chính tên kiểm `scorecard:so-thu-cu`, trong một giao dịch; tên kiểm chưa từng có trong bảng.

```bash
mkdir -p ~/onehub-backups/db && (umask 077; docker exec -e PGPASSWORD=oneinvest one-invest-db pg_dump -U oneinvest -h localhost -d oneinvest -t dq_check_results --data-only -Fc > ~/onehub-backups/db/dq_check_results-truoc-bt34-$(date -u +%Y%m%dT%H%M%SZ).dump)
```

```bash
docker exec -e PGPASSWORD=oneinvest one-invest-db psql -U oneinvest -h localhost -d oneinvest -Atc "SELECT count(*) FROM dq_check_results WHERE check_name = 'scorecard:so-thu-cu'"
```

Mong đợi `0`. Khác 0 thì dừng và báo giám sát.

## 4. Cách lùi

Hoàn lại PR bằng một PR revert rồi kéo `main`: hai trang thôi có khối. Dòng số cũ không ai khác đọc nên để nguyên được. Xoá các dòng ấy là xoá dữ
liệu, cần lời riêng của Mạnh.

## 5. Lệnh kiểm sau

```bash
bash _acceptance/bieu-do-chuan-dau-ra-theo-ngay/rang/chay.sh E10
```

Cần tệp `.claude/ops-test-account.json` khớp DB máy thu ở nơi chạy; thiếu thì lệnh thoát 2, không tự xoay. Mong đợi dòng cuối «E10 đạt», số nguồn có hình bằng số nguồn đang thu. Rồi mở `/ops/collections` và `/ops/quality` trên máy thu nhìn bằng mắt. Dòng
lên máy chủ ở lượt gửi kế, qua danh sách bảng có sẵn của `sync-cloud`; xem lại hai trang ở đó sau khoảng 15 phút.
