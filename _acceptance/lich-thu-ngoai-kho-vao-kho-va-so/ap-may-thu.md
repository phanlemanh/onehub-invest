# Áp ZC37 lịch thu ngoài kho vào kho và sổ lên máy thu

Hai bước: gộp rồi kéo checkout chính (làn Claude), sau đó phiên ZV đổi hai tệp bọc ngoài kho. Không migration, không khởi động lại dịch vụ, không
cài lại lịch, không gì lên cloud. S06 thu số có hiệu lực ngay sau khi kéo, vì tệp ngoài kho của nó đã gọi bản trong kho.

**Điều kiện trước:** PR gộp bằng merge commit (phép đo phạm vi giữ sha của nhánh). Kéo khi không lượt nào của ba lịch đang chạy:
`pgrep -fl 'source s09-danh-ba|source s10-bang-hang|thu-so-s06'` rỗng; bash đọc tệp lệnh trong lúc chạy.

1. **Lệnh áp:**
   - `git -C ~/dev/onehub-invest pull --ff-only origin main`
   - ZV, theo lời giao riêng: tệp `~/.config/onehub/s09-danh-ba-run.sh` và `~/.config/onehub/s10-bang-hang-run.sh` mỗi tệp còn hai dòng,
     `#!/bin/bash` và `exec /bin/bash "$HOME/dev/onehub-invest/scripts/<cùng tên tệp>"`. Plist không đổi. Xong trước 09:00 thứ Hai 28/12.
2. **Số chạy thử:** `--phu` của nhánh, chỉ đọc, ra «sổ phủ 14 trên 24 lịch»; trước vòng là 11. Bước nạp chạy bằng bộ nạp thật trên DB dùng một
   lần (E5). Mỗi lượt S10 thêm một bản và số dòng của bản ấy (bản 21/12 có 243 item); mỗi lượt S09 thêm một bản.
3. **Sao lưu trước:** ZV chép hai tệp cũ thành `<tên>.truoc-zc37` cùng thư mục, quyền giữ nguyên. DB chỉ được thêm dòng theo bản mới.
4. **Cách lùi:** chép hai tệp `.truoc-zc37` về tên cũ. Lùi cả phần sổ thì hoàn lại commit gộp bằng PR rồi kéo. Dòng đã vào sổ để nguyên. Bản S09 hay
   S10 đã nạp giữ lại: đó là dữ liệu trước đây người vẫn gõ tay để nạp.
5. **Lệnh kiểm sau.** Ngay sau khi kéo, không cần DB, đợi «14 trên 24» và mã 0:

```bash
cd ~/dev/onehub-invest && node pipeline/so-luot-chay/nap.mjs --phu
```

Sau lượt S09 thứ Tư 30/12, so sổ với log, đợi mã 0. Chạy sớm hơn thì lệnh này thoát 1 vì log của lịch chưa có lượt mới «không có dòng JOB STEP
nào để so»; đó không phải lỗi áp:

```bash
cd ~/dev/onehub-invest && DATABASE_URL=postgres://oneinvest:oneinvest@localhost:5433/oneinvest node pipeline/so-luot-chay/nap.mjs --kiem
```

Sau mỗi mốc, lượt trong sổ và hai bản mới nhất của S09, S10 kèm số dòng:

```bash
docker exec -e PGPASSWORD=oneinvest -e "PGOPTIONS=-c default_transaction_read_only=on" one-invest-db psql -U oneinvest -h localhost -d oneinvest -c "SELECT schedule, status, count(*), max(started_at) FROM job_runs WHERE schedule IN ('thu-so-s06','s09-danh-ba','s10-bang-hang') GROUP BY 1,2 ORDER BY 1,2" -c "SELECT snapshot_id, count(*) AS dong, count(DISTINCT project_id) AS du_an FROM stg_s10_stock GROUP BY 1 ORDER BY 1 DESC LIMIT 2" -c "SELECT snapshot_id, count(*) AS du_an, sum(CASE WHEN jsonb_typeof(payload->'data')='array' THEN jsonb_array_length(payload->'data') ELSE 0 END) AS can FROM stg_s09_danh_ba WHERE kind='quy-can' GROUP BY 1 ORDER BY 1 DESC LIMIT 2"
```

Mốc kiểm: S06 sau lượt kế trong ngày; S10 thứ Hai 28/12 sau 10:00; S09 thứ Tư 30/12 sau 10:00. Trạng thái trong sổ phải khớp dòng «kết thúc lượt ·
mã …» của log, và bản mới nhất của S10, S09 mang ngày hôm ấy, số dòng và số căn không dưới một nửa bản trước. Trên màn: «Chưa đo» của trang Thu thập từ 13 xuống 10 sau cả ba lượt.
