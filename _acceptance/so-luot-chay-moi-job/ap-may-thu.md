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
docker exec -i -e PGPASSWORD=oneinvest one-invest-db psql -U oneinvest -h localhost -d oneinvest -v ON_ERROR_STOP=1 < db/migrations/182_so_luot_chay_theo_lich.sql && node pipeline/so-luot-chay/nap.mjs --thu && node pipeline/so-luot-chay/nap.mjs
```
<!-- AP>>> -->

Ba bước nối bằng `&&`: `--thu` không ghi gì, in số dòng sẽ thêm của từng mục; nó thoát khác 0 thì bước nạp không chạy, DỪNG và báo dòng nó in. Lịch nạp 15
phút có thể tự chen vào ngay sau bước đầu và nạp trước; khi ấy hai bước sau in «thêm 0», không phải lỗi, số ở mục 5 vẫn phải khớp.

## 2. Số chạy thử

Đo 23/12/2026 khoảng 11:50 giờ VN trên cụm PostGIS dùng một lần ở Mac mini, bản chép log chỉ giữ dòng `JOB STEP`, sổ trống. Số lượt bằng số của một bộ đếm viết
riêng, và bộ đếm ấy ra cùng số trên log gốc lẫn bản chép.

| Mục | Dòng | ok | failed | incomplete | open |
|---|---|---|---|---|---|
| s06-ngay | 360 | 72 | 0 | 0 | 0 |
| cloud-sync | 17.244 | 1.366 | 203 | 1 | 0 |
| s03-nap-15phut | 11.962 | 2.009 | 26 | 2 | 1 |
| s03-nap-dem | 272 | 31 | 2 | 2 | 0 |
| s03-nap-dem/doc-gop | 67 | 31 | 2 | 1 | 0 |
| nap-s05 | 329 | 62 | 1 | 80 | 0 |
| so-luot-chay | 33 | 33 | 0 | 0 | 0 |

Lần nạp đầu 11,5 giây (trần 60), nạp lại 0,3 giây (trần 5) và thêm 0 dòng, `--kiem` 100% ở cả bảy mục. Trên máy thu, mục S06 đã có dòng của BT5 nên chỉ thêm
phần mới.

**Bản chép log khác log gốc ở đâu.** `probes/che-log.mjs` giữ nguyên từng byte của dòng `JOB STEP` và dấu xuống dòng; mọi byte khác thành «x», vì log gốc có số
điện thoại và số định danh. Bộ nạp chỉ đọc dòng có chữ `JOB STEP [`, nên số lượt không đổi; cỡ tệp và số dòng giữ nguyên, nên thời gian đọc vẫn là của khối lượng
thật. Tên tác vụ và tên bước ở các dòng giữ lại vẫn mang tên nguồn thật của S03, S05, S06, nên bản chép là tầng A: thư mục 700, tệp 600,
không lên kho git hay kênh nào. Bản chép có ở Mac mini và M5, cùng đường
`~/.local/share/onehub/log-bt6/`: sang M5 lúc 11:45 giờ VN 23/12/2026 qua đường nội bộ, một lượt duy nhất, bằng khoá quản trị theo lời Mạnh «Cho chép»; 12 tệp, băm hai
đầu khớp. Khi đóng hàng phải dọn ở cả hai máy; dọn ở M5 cần khoá quản trị nên cần lời riêng.

| Tệp (`~/.local/share/onehub/log-bt6/`, chép 23/12/2026) | sha256 |
|---|---|
| s06-ngay.log | `b32a41a382674a9cf5484f04984fc0986ecd3885589fa8440450fcd38987d7bc` |
| cloud-sync.log | `7717ff20cb1d17df79e450cf581311f3ec1a5bc545f025e6ffb3792f445aeb9b` |
| s03-nap-15phut.log | `97a6bf2df8a1eb44571714693022d33d067a40cc3560731e767129677e309d95` |
| s03-nap-dem.log | `fd32a9a6333a6b136032fb3592c1c467ed950c7f9bddbb90a408d220df17ae38` |
| nap-s05.log | `e822175ff3155faf6235cd68e08f5683ea153cf393a3e2ee7f5f63d39e8abee9` |
| so-luot-chay.log | `d892fa0d70b7656c8575c7eb842007620250197bb5a0e825e78551e271cdca0c` |

## 3. Sao lưu trước

182 sửa hai bảng đang có dữ liệu, nên sao lưu cả lược đồ lẫn dòng của hai bảng ấy. Chép luôn tệp lùi ra ngoài kho, vì lùi mã sẽ gỡ tệp ấy khỏi kho:

<!-- <<<SAO-LUU -->
```bash
mkdir -p ~/onehub-backups/db && cp db/migrations/lui/lui-182.sql ~/onehub-backups/db/lui-182.sql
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
docker exec -i -e PGPASSWORD=oneinvest one-invest-db psql -U oneinvest -h localhost -d oneinvest -v ON_ERROR_STOP=1 < ~/onehub-backups/db/lui-182.sql
```
<!-- LUI>>> -->

Mọi dòng đã nạp ở lại; hai ô mới được cất ở
`job_step_lich_182`, áp lại 182 thì về đúng chỗ. Hai lịch có dòng trùng nhau từng chữ thì tệp lùi dừng, in số dòng trùng, không đổi gì.

## 5. Lệnh kiểm sau

<!-- <<<KIEM -->
```bash
node pipeline/so-luot-chay/nap.mjs && node pipeline/so-luot-chay/nap.mjs --kiem
docker exec -e PGPASSWORD=oneinvest one-invest-db psql -U oneinvest -h localhost -d oneinvest -Atc "SELECT schedule, job = 'doc-gop-hang-ngay' AS doc_gop, status, count(*) FROM job_runs GROUP BY 1, 2, 3 ORDER BY 1, 2, 3"
```
<!-- KIEM>>> -->

`--kiem` in bảy dòng, mỗi dòng 100% hoặc có «chờ nạp», thoát 0. Rồi lệnh phủ, phải in «sổ phủ 6 trên 25 lịch · chưa đo 18 · chạy liên tục 1» và thoát 0:

```bash
node pipeline/so-luot-chay/nap.mjs --phu
```

Báo số thật cạnh số ở mục 2. Log dài thêm mỗi lượt nên ba cột `ok`, `failed`, `incomplete` chỉ được bằng hoặc lớn hơn; cột nào nhỏ hơn thì DỪNG và báo, không tự sửa
cho khớp. Cột `open` là lượt đang chạy, lên xuống là bình thường, mỗi mục tối đa 1.
