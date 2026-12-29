# Hồ sơ áp — VHZ3 vá gốc bộ hẹn khởi động lại

Bản vá: `collector/openclaw/hoi-phien-s03-extension.patch`, chồng lên bản vá mã album
`collector/openclaw/ma-album-s03-extension.patch`. Cài là thay `dist` của plugin
`zalouser` trên gateway thật; việc cài và khởi động lại gateway cần **lời riêng của
Mạnh ngay lúc làm** — chữ ký Cổng Bằng chứng không phủ việc ấy.

## 1. Lệnh áp

Chạy trên Mac mini, từ `~/dev/openclaw` (kho nguồn gateway, ngoài kho này):

```bash
# 1.1. Dựng bản có cả hai tệp vá vào thư mục tạm (không đụng kho nguồn)
cd ~/dev/onehub-invest-zcode
. collector/openclaw/tests/hoi-phien/dung.sh
rm -rf /tmp/vhz3-cai && hp_dung /tmp/vhz3-cai \
  "$PWD/collector/openclaw/hoi-phien-s03-extension.patch"

# 1.2. Sao lưu dist đang chạy trước khi thay
DIST=$(ls -d ~/dev/openclaw/dist 2>/dev/null || ls -d ~/.openclaw/../openclaw/dist)
tar -czf ~/backup/vhz3-dist-truoc-ap-$(date +%Y%m%d-%H%M%S).tar.gz -C ~/dev/openclaw dist

# 1.3. Thay dist (chỉ thư mục dist của plugin dựng tạm), rồi khởi động lại gateway
#      — KHỞI ĐỘNG LẠI GATEWAY CẦN LỜI RIÊNG CỦA MẠNH NGAY LÚC LÀM.
```

Lệnh thay dist đúng chỗ và lệnh khởi động lại điền lúc cài theo chỉ dẫn của giám sát —
hồ sơ này không chứa lệnh ghi lên gateway thật; phần diễn tập cài–lùi đã chạy trong
phép đo `dien-tap` (E6).

## 2. Số chạy thử (29/12, bản vá sha nhánh `zcode/zv-hoi-phien`)

- `chay.sh tu-noi-lai` — «VHZ3-AC-1 đạt: 33 ca», «hai ca thật 29/12 đạt: 7 dạng»,
  bản phá nuốt-kho đỏ đúng 4/4 ca.
- `chay.sh mat-phien` — «VHZ3-AC-2 đạt: 7 ca», bản phá đỏ đúng câu (3/3 và 1/1),
  số lần đăng nhập từng ca bằng bản trước vòng (ca 6: 183 = 183).
- `chay.sh nhat-ky` — «mười dạng đạt»; chiều đỏ 10/10 + hai bản phá đỏ đúng câu.
- Test đơn vị `zalo-js.session-query.test.ts` — 16/16 (mỗi hàng bảng quyết định một ca).
- Bộ test có sẵn của plugin (shard zalo): 232/232 trên bản vá, nền trước vá 216/216 —
  không giảm ca.

## 3. Sao lưu trước

`tar -czf ~/backup/vhz3-dist-truoc-ap-<giờ>.tar.gz -C ~/dev/openclaw dist` ngay trước
bước 1.3 (bước 1.2). Lùi xong so `diff -r` rỗng với bản sao lưu (như phép đo `dien-tap`).

## 4. Cách lùi

Khôi phục `dist` từ tệp sao lưu của mục 3, khởi động lại gateway (cùng cần lời riêng của
Mạnh lúc làm). Bản vá chỉ chạm `dist` của plugin `zalouser`; mã album của S03 nằm trong
`dist` đó và được khôi phục nguyên vẹn cùng lúc.

## 5. Lệnh kiểm sau (năm điều đã dùng hai lần ngày 29/12)

1. `openclaw gateway call health --json` — kênh zalouser `linked=true`, `running=true`,
   `lifecycle=ready`, không `lastError`.
2. Nhật ký gateway có dòng «kênh lên» sau khi mở và dòng gửi ra nhóm kiểu
   `post 202 … accepted` đầu tiên sau lúc cài.
3. `~/.openclaw/logs/oneinvest-zalo-pipe.log` — dòng `heartbeat zalouser up accs=1/1`.
4. `openclaw gateway call channels.status --json` — `restartPending=false`,
   `reconnectAttempts=0`, không trạng thái đóng băng.
5. Nhật ký bộ canh hai lượt kế tiếp đều «ok».

Sau cài, đếm 14 ngày theo hợp đồng: mỗi lần kết nối đóng phải có «kênh lên» hoặc dòng
«mất phiên»/«chưa hỏi được phiên» trong 2 phút; đếm riêng số lần đóng mang mã 1000,
so với 10 lần của 35 ngày trước.

## Hai điều bắt buộc

- **Khởi động lại gateway cần lời riêng của Mạnh ngay lúc làm** — cả lúc cài lẫn lúc lùi.
- **Bản vá không cứu ca phiên bị máy chủ đẩy ra** — ca ấy chỉ có quét QR.

## Sau khi cài xong

Lời thường trực «kênh S03 đứt mà phiên còn thì mở riêng kênh» của Mạnh (29/12,
`~/.config/onehub/s03-mo-lai/quy-tac-mo-lai.md`) **hết hiệu lực** — bộ hẹn vá gốc tự nối
kênh, không cần và không được gọi `channels.start` tay theo quy tắc cũ nữa.
