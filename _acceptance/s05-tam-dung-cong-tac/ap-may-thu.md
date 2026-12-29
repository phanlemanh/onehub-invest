# ZC33 S05 tạm dừng có công tắc — hồ sơ áp

Hai phần tách nhau. Phần A đi theo chữ ký Cổng Bằng chứng. Phần B cần **lời riêng của Mạnh**, vì là lịch launchd; chữ ký không phủ phần B.

## A. Mã

- Áp: gộp PR vào `main`, rồi kéo checkout chính như mọi PR. Lượt lịch kế chạy script mới. Không ghi DB, không khởi động lại dịch vụ.
- Kiểm sau, trên lượt lịch kế: `tail -5 pipeline/logs/apify-facebook.log` có dòng «S05 tạm dừng theo vòng đời», không có «bận >5′» mới.
- Lùi: hoàn lại commit gộp.

## B. Cài lại lịch S05 — chờ lời riêng của Mạnh, phiên ZV làm

**Vì sao:** tệp lịch đang cài trên máy thu là bản 21/10, chạy 0, 6, 12, 18 giờ mỗi ngày (28 lượt một tuần). Kho đã đổi sang 06:00 Thứ Ba, Thứ
Sáu từ 25/10 (hai lượt một tuần, kèm trần 100 tin và cửa sổ 5 ngày) nhưng chưa ai cài. Nay vô hại vì S05 tạm dừng.

**Điều kiện chặn: chưa làm xong phần B thì không mở nguồn S05.** Mỗi lượt thu thật tốn tiền ở nhà cung cấp.

1. Số chạy thử (chỉ đọc). Ngày 22/12 lệnh dưới in ba chỗ khác: chú thích, danh sách giờ, khối trần và cửa sổ.

   ```bash
   diff <(sed "s|__ROOT__|$HOME/dev/one-invest|g" ~/dev/onehub-invest/pipeline/cron/com.oneinvest.apify-facebook.plist) ~/Library/LaunchAgents/com.oneinvest.apify-facebook.plist
   ```

2. Sao lưu trước.

   ```bash
   cp -p ~/Library/LaunchAgents/com.oneinvest.apify-facebook.plist ~/.config/onehub/com.oneinvest.apify-facebook.plist.bak-zc33
   ```

3. Cài. Làm lúc job đang nghỉ, tránh năm phút quanh 0, 6, 12, 18 giờ. Tệp lịch không có `RunAtLoad`, nên cài không làm job chạy ngay.

   ```bash
   P=~/Library/LaunchAgents/com.oneinvest.apify-facebook.plist && sed "s|__ROOT__|$HOME/dev/one-invest|g" ~/dev/onehub-invest/pipeline/cron/com.oneinvest.apify-facebook.plist > "$P.moi" && plutil -lint "$P.moi" && chmod 600 "$P.moi" && mv "$P.moi" "$P" && launchctl bootout "gui/$(id -u)" "$P"; launchctl bootstrap "gui/$(id -u)" "$P"
   ```

4. Kiểm sau: lệnh ở bước 1 không in gì; lệnh dưới in đúng hai mốc (`Weekday` 2 và 5, `Hour` 6) và `S05_RESULTS_LIMIT => 100`.

   ```bash
   launchctl print "gui/$(id -u)/com.oneinvest.apify-facebook" | grep -E 'Weekday|Hour|S05_'
   ```

5. Lùi: chép bản sao lưu về chỗ cũ rồi chạy lại hai lệnh `launchctl` ở bước 3.
