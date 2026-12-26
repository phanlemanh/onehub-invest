# Áp BT5 sổ lượt chạy S06 lên DB máy thu — năm thứ cho lời áp (ROADMAP §3 mục 50)

Chữ ký Cổng Bằng chứng của hồ sơ này kèm lời áp hai việc lên **DB máy thu** (`oneinvest` :5433): migration 178 (hai bảng mới, một view mới, không
chạm bảng nào có sẵn) và lần nạp đầu từ `pipeline/logs/chotot.log`. **Cloud:** không có gì lên cloud.

**Không thuộc lời áp này:** cài lịch `com.oneinvest.so-luot-chay` 15 phút một lần. Đó là việc riêng của phiên ZV, sau khi áp xong.

**Điều kiện trước, đủ cả ba:**

1. PR của BT5 và của ZC29 đã gộp, checkout chính đã kéo `main`. PR gộp bằng merge commit; squash làm mất hai sha trong `diff-vong.json`.
2. Log đã có ít nhất một lượt S06 in giờ: `grep -c 'JOB STEP \[chotot-daily\].* luc ' pipeline/logs/chotot.log` lớn hơn 0.
3. `scripts/chotot-daily.sh` vẫn đúng năm bước. Nạp lần đầu phải đứng trước lúc tệp bọc thêm bước, không thì các lượt cũ bị ghi là thiếu bước.

Tránh hai khung S06 chạy: 05:30–06:30 và 14:00–15:00 giờ VN.

## 1. Lệnh áp

Mọi lệnh chạy ở `~/dev/onehub-invest`, sau mục 3:

```bash
export DATABASE_URL=postgres://oneinvest:oneinvest@localhost:5433/oneinvest
docker exec -i -e PGPASSWORD=oneinvest one-invest-db psql -U oneinvest -h localhost -d oneinvest -v ON_ERROR_STOP=1 < db/migrations/178_so_luot_chay.sql
node pipeline/so-luot-chay/nap.mjs --thu    # in «chạy thử, không ghi — chotot-daily: thêm N dòng bước», thoát 0
node pipeline/so-luot-chay/nap.mjs          # thêm đúng N ấy
```

Bước `--thu` thoát 3 nghĩa là log có dòng không đọc được hoặc bước lạ: DỪNG, báo dòng ấy, chưa nạp.

## 2. Số chạy thử

Đo 21/12/2026 trên máy M5: log thật của máy thu chép sang, sổ trống trên cụm PostGIS dùng một lần dựng từ migration.

| Ô | Số |
|---|---|
| Dòng bước vào sổ, lần nạp đầu | 345 |
| Dòng không đọc được · bước lạ | 0 · 0 |
| Nạp lại ngay sau đó | thêm 0 |
| `--kiem` | trong log 345 · trong sổ 345 (100%) · không đọc được 0 |
| `job_runs` | 69 lượt, cả 69 đủ 5 bước, `ok` |
| Thời gian một lượt nạp | dưới 1 giây |

Log dài thêm 5 dòng mỗi lượt, hai lượt mỗi ngày. Lúc áp, N phải bằng số đếm độc lập:
`grep -c 'JOB STEP \[chotot-daily\]' pipeline/logs/chotot.log`.

## 3. Sao lưu trước

Migration chỉ thêm bảng mới, nên sao lưu lược đồ là đủ:

```bash
mkdir -p ~/onehub-backups/db
docker exec -e PGPASSWORD=oneinvest one-invest-db pg_dump -U oneinvest -h localhost --schema-only oneinvest \
  > ~/onehub-backups/db/truoc-bt5-$(date -u +%Y%m%dT%H%M%SZ).sql
ls -la ~/onehub-backups/db/truoc-bt5-*.sql   # phải khác 0 byte
docker exec -e PGPASSWORD=oneinvest one-invest-db psql -U oneinvest -h localhost -d oneinvest -Atc \
  "SELECT to_regclass('job_step_runs'), to_regclass('job_step_rejects'), to_regclass('job_runs')"   # phải in ba ô trống: ||
```

## 4. Cách lùi

Chạy khi Mạnh gõ lời lùi. Lịch đã cài thì phiên ZV gỡ lịch trước.

```sql
DROP VIEW IF EXISTS job_runs;
DROP TABLE IF EXISTS job_step_rejects, job_step_runs;
```

Không mất gì không dựng lại được: áp lại 178 rồi nạp lại là sổ đầy từ log, trừ phần log đã bị cắt.

## 5. Lệnh kiểm sau

```bash
node pipeline/so-luot-chay/nap.mjs && node pipeline/so-luot-chay/nap.mjs --kiem   # «trong sổ … (100%) · không đọc được 0», thoát 0
docker exec -e PGPASSWORD=oneinvest one-invest-db psql -U oneinvest -h localhost -d oneinvest -Atc \
  "SELECT status, count(*), min(steps_seen), max(steps_seen) FROM job_runs GROUP BY 1"
docker exec -e PGPASSWORD=oneinvest one-invest-db psql -U oneinvest -h localhost -d oneinvest -Atc \
  "SELECT run_key, status, failed_step, failed_exit_code, last_step FROM job_runs WHERE status IN ('failed', 'incomplete')"
```

Báo số thật cạnh số ở mục 2. Lệch thì DỪNG và báo, không tự sửa cho khớp. Lượt S06 kế tiếp chạy xong, nạp lại: phải thêm đúng 5 dòng, và lượt ấy
có `started_at`, `ended_at`.
