# Tờ triển khai — ZC7 tín hiệu lần thu

Chỉ áp khi Mạnh cho lời riêng. Gộp PR chưa đồng nghĩa đang chạy.

| Tệp | Có hiệu lực khi nào |
|---|---|
| `collector/scripts/zalo-heartbeat.sh` | nhịp kế (15 phút) sau `git pull` ở checkout chính |
| `collector/src/api/server.ts`, `collector/src/core/lan-thu.ts` | sau khi dựng lại `collector/dist` VÀ khởi động lại dịch vụ `com.oneinvest.collector-api` |

Giữa hai mốc ấy script mới gọi máy chủ cũ: lời gọi rỗng bị trả 400, log nhịp thêm một dòng `beat lan-thu 400` mỗi 15 phút, không ảnh hưởng thu tin.

Lệnh áp (ZV làm theo lời giao, checkout chính, ngoài giờ nạp S03 và ngoài các lượt S01, S02 đang đọc `dist`):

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
