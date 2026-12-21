# Áp HT73 lên Mac mini

Nháp. Chỉ chạy sau khi có chữ ký Cổng Bằng chứng và lời riêng của Mạnh cho từng phần.

## 1. Lệnh áp

Phần A, cài tác vụ gỡ. DB không ngừng, lúc nào cũng làm được:

```bash
bash scripts/colima-tu-len/cai.sh cai --that
```

Phần B, diễn tập. DB ngừng một lần:

```bash
bash scripts/colima-tu-len/cai.sh dien-tap          # chỉ in kế hoạch và soát điều kiện
bash scripts/colima-tu-len/cai.sh dien-tap --that
```

Bước bên trong phần B: soát rào → `colima stop` êm → chờ hết tiến trình `limactl` → gỡ nạp hai tác vụ → đặt dấu vết 17/12 (ba tệp số, ngày ghi lùi về trước giờ khởi động máy,
`ha.sock` chết) và thử nối thấy «refused» → nạp lại hai tác vụ → chờ DB → đếm dòng. Chạy tách khỏi phiên, để phiên chết thì lệnh vẫn đi tới cùng.

Cấm trong script: `docker stop one-invest-db` (làm mất nghĩa `unless-stopped`), `colima stop --force`, `colima start` tay khi tác vụ colima đang nạp (sinh vòng lặp 10 giây một lần, đã
gặp 23/11).

## 2. Khung giờ phần B

Bộ nạp S03 chạy mỗi 15 phút từ 7:00 tới 22:00; nửa đêm có lượt nạp Zalo; 5:30 có lượt nạp S06. Đề xuất 23:00–23:40 hoặc 1:30–4:30, khi `s4` rỗng và không có DB lượt nào đang chạy trong Docker.
Các tác vụ lặp mỗi 1, 5 và 15 phút (`ops-apply`, thu đuôi S06, đồng bộ cloud) sẽ hỏng vài lượt rồi tự chạy lại. Cổng nhận tin S03 ghi bản thô ra đĩa, không cần DB.

## 3. Số chạy thử

Chưa có. Lấy từ E8: số giây dừng, số giây từ lúc launchd nạp tới lúc container lên, tổng số giây ngừng. Ước hiện nay khoảng 2 phút; theo hạn chờ trong mã Lima, riêng bước dừng êm có thể kéo tới 6 phút khi máy ảo không chịu tắt.

## 4. Sao lưu trước

Bản sao lưu DB hằng ngày ra SSD, dưới 24 giờ, script tự soát. Phần B không đổi bản phần mềm và không đụng đĩa máy ảo.

## 5. Lùi

- Phần A: `bash scripts/colima-tu-len/cai.sh go --that`. Mọi thứ về như trước khi cài.
- Phần B: bất kỳ lỗi nào sau `colima stop`, hoặc quá 3 phút DB chưa lên, thì xét theo thứ tự:
  1. Còn tiến trình `limactl` của máy ảo: `colima stop` êm một lần, chờ hết. Không hết thì **không dời tệp, không nạp gì**, in «CẦN NGƯỜI», báo GS và Mạnh ngay.
  2. Không còn tiến trình nào: dời ba tệp số.
  3. Tác vụ colima chưa nạp thì `bootstrap`; đã nạp mà không có tiến trình thì `kickstart`.
  4. Vẫn không lên thì dừng, báo GS và Mạnh ngay.
- Số dòng giảm: dừng và báo, không tự khôi phục từ bản sao lưu.

## 6. Kiểm sau

```bash
tail -5 pipeline/logs/colima-tu-len.log
launchctl list sh.brew.colima
node scripts/check-freshness.mjs
```
