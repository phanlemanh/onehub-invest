# Áp BT6 sổ lượt chạy mọi job lên DB máy thu — năm thứ cho lời áp (ROADMAP §3 mục 50)

Chữ ký Cổng Bằng chứng của hồ sơ này kèm lời áp hai việc lên **DB máy thu** (`oneinvest` :5433): migration 182 (thêm hai cột vào `job_step_runs`,
một cột vào `job_step_rejects`, đổi khoá trùng, viết lại view `job_runs`) và lần nạp đầu của năm lịch mới. **Cloud:** không có gì lên cloud.

**Không thuộc lời áp này:** không cài, không gỡ, không khởi động lại lịch nào. Lịch `com.oneinvest.so-luot-chay` đã cài từ BT5, tự dùng mã mới.

**Điều kiện trước, đủ cả ba:**

1. PR của BT6 đã gộp bằng merge commit; squash làm mất hai sha trong `diff-vong.json`.
2. Checkout chính vừa kéo `main`. Từ lúc kéo tới lúc áp xong, lượt nạp 15 phút thoát 2 «chưa áp 182» và không ghi gì, nên áp ngay sau khi kéo.
3. Giữ khoá `s4` do giám sát cấp cho bước áp.

## 1. Lệnh áp

Mọi lệnh chạy ở `~/dev/onehub-invest`, sau mục 3. Đặt một lần cho cửa sổ lệnh:

```bash
export DATABASE_URL=postgres://oneinvest:oneinvest@localhost:5433/oneinvest
```

<!-- <<<AP -->
```bash
docker exec -i -e PGPASSWORD=oneinvest one-invest-db psql -U oneinvest -h localhost -d oneinvest -v ON_ERROR_STOP=1 < db/migrations/182_so_luot_chay_theo_lich.sql
node pipeline/so-luot-chay/nap.mjs --thu
node pipeline/so-luot-chay/nap.mjs
```
<!-- AP>>> -->

Lệnh `--thu` không ghi gì, in số dòng sẽ thêm của từng mục và thoát 0. Thoát 2 hay 3 thì DỪNG, báo dòng nó in, chưa nạp.

## 2. Số chạy thử

SO-CHAY-THU

## 3. Sao lưu trước

182 sửa hai bảng đang có dữ liệu, nên sao lưu cả lược đồ lẫn dòng của hai bảng ấy:

<!-- <<<SAO-LUU -->
```bash
mkdir -p ~/onehub-backups/db
docker exec -e PGPASSWORD=oneinvest one-invest-db pg_dump -U oneinvest -h localhost -t job_step_runs -t job_step_rejects -t job_runs oneinvest > ~/onehub-backups/db/truoc-bt6-$(date -u +%Y%m%dT%H%M%SZ).sql
ls -la ~/onehub-backups/db/truoc-bt6-*.sql
docker exec -e PGPASSWORD=oneinvest one-invest-db psql -U oneinvest -h localhost -d oneinvest -Atc "SELECT job_step_runs.n, job_step_rejects.n FROM (SELECT count(*) AS n FROM job_step_runs) job_step_runs, (SELECT count(*) AS n FROM job_step_rejects) job_step_rejects"
```
<!-- SAO-LUU>>> -->

Tệp sao lưu phải khác 0 byte. Ghi lại hai số dòng.

## 4. Cách lùi

Chạy khi Mạnh gõ lời lùi. Lùi mã ở `main` và kéo về TRƯỚC, rồi chạy ngay lệnh dưới. Bộ nạp của BT5 chạy trên lược đồ 182 thì thoát 1 và không ghi gì, nên khoảng giữa
không làm hỏng dòng nào.

<!-- <<<LUI -->
```bash
docker exec -i -e PGPASSWORD=oneinvest one-invest-db psql -U oneinvest -h localhost -d oneinvest -v ON_ERROR_STOP=1 < db/migrations/lui/lui-182.sql
```
<!-- LUI>>> -->

Lùi mã sẽ gỡ luôn hai tệp SQL, nên chép `db/migrations/lui/lui-182.sql` ra ngoài kho trước khi kéo. Mọi dòng đã nạp ở lại; hai ô mới được cất ở
`job_step_lich_182`, áp lại 182 thì về đúng chỗ. Hai lịch có dòng trùng nhau từng chữ thì tệp lùi dừng, in số dòng trùng, không đổi gì.

## 5. Lệnh kiểm sau

```bash
node pipeline/so-luot-chay/nap.mjs && node pipeline/so-luot-chay/nap.mjs --kiem   # bảy dòng, «trong sổ … (100%)» hoặc có «chờ nạp», thoát 0
node pipeline/so-luot-chay/nap.mjs --phu                                         # «sổ phủ 6 trên 25 lịch · chưa đo 18 · chạy liên tục 1», thoát 0
docker exec -e PGPASSWORD=oneinvest one-invest-db psql -U oneinvest -h localhost -d oneinvest -Atc \
  "SELECT schedule, status, count(*) FROM job_runs GROUP BY 1, 2 ORDER BY 1, 2"
```

Báo số thật cạnh số ở mục 2. Số chỉ được lớn hơn, vì log dài thêm mỗi lượt; nhỏ hơn hay lệch trạng thái của lượt cũ thì DỪNG và báo, không tự sửa cho khớp.
