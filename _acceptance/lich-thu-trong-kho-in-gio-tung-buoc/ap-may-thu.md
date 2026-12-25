# Áp ZC36 lịch thu trong kho in giờ từng bước lên máy thu

Gộp chính là áp: năm lịch gọi thẳng tệp bọc trong checkout chính, lượt kế tự dùng mã mới. Không migration, không ghi dữ liệu, không khởi động
lại dịch vụ, không cài lại lịch, không gì lên cloud.

**Điều kiện trước:** PR gộp bằng merge commit (phép đo phạm vi giữ sha của nhánh). Kéo checkout chính khi không lịch nào trong bốn lịch dài
đang chạy (`pgrep -fl 'airdna-daily|weekly-with-jitter|s08-weekly|smoke-daily'` rỗng): bash đọc tệp lệnh trong lúc chạy.

1. **Lệnh áp:** `git -C ~/dev/onehub-invest pull --ff-only origin main`.
2. **Số chạy thử:** 24/12, mã của nhánh, chỉ đọc: `node pipeline/so-luot-chay/nap.mjs --phu` ra «sổ phủ 11 trên 24 lịch», mã 0. Trước vòng: 6 trên 25.
   Lượt nạp 15 phút đầu tiên sau khi kéo thêm 0 dòng của năm lịch này, vì log cũ của chúng không có dòng `JOB STEP`.
3. **Sao lưu trước:** không cần, không ghi gì đè lên. Log và sổ chỉ được thêm dòng.
4. **Cách lùi:** hoàn lại commit gộp bằng PR rồi kéo. Dòng đã vào sổ để nguyên.
5. **Lệnh kiểm sau**, sau một lượt thật của mỗi lịch (thu đuôi S06 trong 5 phút; S02 19:05; smoke 20:00; S08 06:30 và thu S01 19:30 Chủ nhật):

```bash
cd ~/dev/onehub-invest && node pipeline/so-luot-chay/nap.mjs --phu && node pipeline/so-luot-chay/nap.mjs --kiem
```

```bash
docker exec -e PGPASSWORD=oneinvest -e "PGOPTIONS=-c default_transaction_read_only=on" one-invest-db psql -U oneinvest -h localhost -d oneinvest -c "SELECT schedule, status, count(*), max(started_at) FROM job_runs WHERE schedule IN ('s02-ngay','collector','smoke','s08-danh-muc','thu-duoi-s06') GROUP BY 1,2 ORDER BY 1,2"
```

Mỗi lịch phải có lượt, trạng thái khớp mã thoát (`launchctl list | grep com.oneinvest`), trừ ba ca biên ghi ở `contract.md`. Thu đuôi S06 chừng 200 tới
220 lượt mỗi ngày.

Trên màn: tab «Chưa đo» của trang Thu thập ở máy thu là 18 trước khi áp (đo 24/12), giảm một khi mỗi lịch có lượt đầu, còn 13 sau lượt thu S01 tối Chủ nhật 27/12.
