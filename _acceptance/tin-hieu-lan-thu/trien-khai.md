# Tờ triển khai — ZC7 tín hiệu lần thu

Chỉ áp khi Mạnh cho lời riêng. Gộp PR chưa đồng nghĩa đang chạy.

Mạnh cho áp lúc 06:57 ngày 26/12/2026 (giờ VN), nguyên văn: «Cho áp ZC7 chiều 26/12, gồm khởi động lại dịch vụ nhận bài; chấp nhận
hạn chế phễu S03 tới khi có HT102».

## Số chạy thử

Dựng ở thư mục tạm từ đầu nhánh 32946a18b, 06:59 ngày 26/12, không đụng `dist` đang chạy:

- Dựng 1 giây. So với bản đang chạy (dựng 11/12), ngoài `dist/test` đúng ba tệp khác: `api/server.js` và `core/lan-thu.js` (mới) của
  ZC7; bộ thu chi tiết S01 (`*-listing.js`) của ZC34, đã gộp mà chưa dựng.
- Bốn tệp test của ZC7 trên bản dựng ấy: 22/22 đạt.
- Mốc so trước khi áp: ngày 25/12 (giờ UTC) cả khung 07:00–20:00 giờ VN mỗi giờ 57–61 bản thu qua dịch vụ nhận bài.
- Lượt nạp S03 15 phút một lần, mỗi lượt chạy 7–8 phút từ mốc :00, :15, :30, :45. Khe để khởi động lại: phút 10–14 sau mốc.

Dựng thử lại 14:24 ngày 26/12 sau khi lấy main 298b7c606 (đầu nhánh d51a9f88c): `collector/` không đổi, vẫn đúng ba tệp khác ấy.
Không chạy lại 22 ca trên máy thu, vì máy đang dành cho lượt ghim HT87; CI của PR chạy chúng.

## Lệnh và kiểm

| Tệp | Có hiệu lực khi nào |
|---|---|
| `collector/scripts/zalo-heartbeat.sh` | nhịp kế (15 phút) sau `git pull` ở checkout chính |
| `collector/src/api/server.ts`, `collector/src/core/lan-thu.ts` | sau khi dựng lại `collector/dist` VÀ khởi động lại dịch vụ `com.oneinvest.collector-api` |

Giữa hai mốc ấy script mới gọi máy chủ cũ: lời gọi rỗng bị trả 400, log nhịp thêm một dòng `beat lan-thu 400` mỗi 15 phút, không ảnh hưởng thu tin.

Lệnh áp (ZV làm theo lời giao, checkout chính, ngoài giờ nạp S03 và ngoài các lượt S01, S02 đang đọc `dist`; dòng `cp` là sao lưu):

```bash
cd ~/dev/onehub-invest && git pull --ff-only origin main
cd ~/dev/onehub-invest/collector && cp -R dist "dist.bak-$(date +%Y%m%d%H%M)" && npm run build
launchctl kickstart -k gui/$(id -u)/com.oneinvest.collector-api
```

Khởi động lại dùng đường tắt êm có sẵn: máy chủ ngừng nhận, ghi hết bộ đệm rồi mới thoát; hook giữ tin và gửi lại trong lúc ấy.
Nếu ZC31 lượt tuần S01 giữ danh sách được duyệt dựng lại cùng đợt thì chỉ dựng một lần; ZC31 không cần khởi động lại dịch vụ.

Kiểm sau: máy chủ trả lời ở cổng 9210; trong 16 phút tệp `collector/state/lan-thu-gan-nhat__S03.json` có `moc` mới; tới một nhịp
không có bài thì `moc` nhích mà `mocCoTin` đứng yên; số bản thu S03 mỗi giờ như trước.

Lùi: trả bản `dist.bak-<mốc>` về `dist`, khởi động lại dịch vụ. Script nhịp tim không cần lùi (gọi hỏng thì log nhịp thêm một dòng `beat lan-thu <mã>`).
