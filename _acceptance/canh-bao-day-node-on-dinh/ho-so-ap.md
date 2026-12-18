# Hồ sơ áp lên máy thu — canh-bao-day-node-on-dinh (VH15)

**Việc áp.** Cài lại plist `com.oneinvest.canh-bao-day` trên máy thu bằng bộ cài mới, đúng một lần sau khi VH15 gộp (Hỏi-1, sổ
`d-20261206T002043Z-8`). Plist hiện tại do VH1b cài, mang đường node đã giải (`…/node-v24.21.0/bin/node`); plist mới mang
`/Users/manhphan/.local/bin/node`, nên nâng node rồi xoá bản cũ không làm job chết. Không DB, không cloud, không token mới.

**Khi nào và ai làm.** SAU khi PR VH15 gộp, từ checkout chính `~/dev/onehub-invest` ở `main` (đã `git pull --ff-only origin main`).
Nạp lại plist launchd cần lời riêng của Mạnh; chữ ký Cổng Bằng chứng không thay lời ấy. ZV (làn vận hành) thực thi qua tin GIAO của
LL. Agent không tự nạp launchd, không nâng node, không đọc hay in token: `cai` chỉ kiểm tệp token có mặt và quyền 0600.

## 1. Lệnh áp

Mọi lệnh chạy ở `~/dev/onehub-invest`, sau bước sao lưu ở mục 3.

```bash
node scripts/canh-bao-day/cai.mjs cai
```

Mong đợi: `đã cài com.oneinvest.canh-bao-day: mỗi 5′ (RunAtLoad), log …/pipeline/logs/canh-bao-day.log`. Lệnh tự `bootout` bản cũ
rồi `bootstrap` bản mới. Thoát 2 kèm câu `mang số phiên bản` (PATH của shell mở đầu bằng đường có số phiên bản) thì chỉ thẳng:

```bash
node scripts/canh-bao-day/cai.mjs cai --node ~/.local/bin/node
```

Thoát 2 vì lý do khác (gốc không ở `main`, token vắng hay sai quyền, node không chạy được): dừng và báo LL, không sửa tay.

## 2. Chạy thử (trước khi áp, không ghi gì)

```bash
node scripts/canh-bao-day/cai.mjs ve > /tmp/vh15-ve.plist && plutil -extract ProgramArguments.0 raw -o - /tmp/vh15-ve.plist
```

Mong đợi: `/Users/manhphan/.local/bin/node`. Lệnh `ve` thoát 2 với câu `mang số phiên bản` thì chạy lại kèm `--node
~/.local/bin/node`, và dùng đúng cờ ấy ở mục 1. Số đo của vòng (lượt chấm): test `VH15-AC-1`–`VH15-AC-5` trên cây node tạm, diễn
tập đổi node bằng tiến trình con (AC-4), launchd thật trên M5 (AC-9).

## 3. Sao lưu trước

```bash
mkdir -p ~/.local/share/onehub/sao-luu-plist && cp -p ~/Library/LaunchAgents/com.oneinvest.canh-bao-day.plist ~/.local/share/onehub/sao-luu-plist/com.oneinvest.canh-bao-day.plist.bak-$(date -u +%Y%m%dT%H%M%SZ)
```

Bản sao lưu đặt ngoài `~/Library/LaunchAgents` để launchd không nạp nó lúc đăng nhập. Ghi lại tên tệp vừa tạo, và ghi đường node
của plist cũ:

```bash
plutil -extract ProgramArguments.0 raw -o - ~/Library/LaunchAgents/com.oneinvest.canh-bao-day.plist
```

## 4. Cách lùi

Thay `<tệp sao lưu>` bằng tên ghi ở mục 3:

```bash
launchctl bootout gui/$(id -u) ~/Library/LaunchAgents/com.oneinvest.canh-bao-day.plist
```

```bash
cp -p ~/.local/share/onehub/sao-luu-plist/<tệp sao lưu> ~/Library/LaunchAgents/com.oneinvest.canh-bao-day.plist
```

```bash
launchctl bootstrap gui/$(id -u) ~/Library/LaunchAgents/com.oneinvest.canh-bao-day.plist
```

Bản lùi mang lại đường node cũ: chỉ chạy được khi bản node ghi trong đó còn trên đĩa (xem dòng ghi ở mục 3). Lùi mã thì hoàn lại PR
VH15 trên `main`; plist đã cài vẫn chạy được với bộ cài cũ.

## 5. Lệnh kiểm sau

1. Đường node của plist đã cài:

   ```bash
   plutil -extract ProgramArguments.0 raw -o - ~/Library/LaunchAgents/com.oneinvest.canh-bao-day.plist
   ```

   Mong đợi: `/Users/manhphan/.local/bin/node`.
2. Một dòng log mới trong 5′ (lượt RunAtLoad, rồi nhịp 300 giây). Đếm trước, chờ, đếm lại:

   ```bash
   grep -c 'canh-bao-boc: lượt xong' pipeline/logs/canh-bao-day.log
   ```

   Mong đợi: số đếm tăng ít nhất 1 trong 5′ kể từ lệnh áp.
3. `kiem`:

   ```bash
   node scripts/canh-bao-day/cai.mjs kiem
   ```

   Mong đợi: thoát 0, các dòng `com.oneinvest.canh-bao-day: đã nạp` và `node: /Users/manhphan/.local/bin/node — ổn định`.

Lệch bất kỳ bước nào: lùi theo mục 4 rồi báo LL kèm đầu ra nguyên văn.
