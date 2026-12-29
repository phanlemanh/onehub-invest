# Hồ sơ áp — VHZ3 vá gốc bộ hẹn khởi động lại

Bản vá: `collector/openclaw/hoi-phien-s03-extension.patch`, chồng lên bản vá mã album
`collector/openclaw/ma-album-s03-extension.patch`. Cài là **chỉ thay
`~/.openclaw/extensions/zalouser/dist`**; KHÔNG chép `openclaw.plugin.json` (bản trong
thư mục dựng thiếu khoá `pluginHooks` mà máy đang dùng — đã so hai tệp khác nhau).

> Chỉ chạy khi Mạnh cho lời riêng ngay lúc làm — việc cài và khởi động lại gateway cần
> lời riêng, chữ ký Cổng Bằng chứng không phủ.

## 1. Lệnh áp

Không cài trong khung bộ canh đang chạy dở. Thư mục dựng dùng `tam_that` như
`dung-tu-patch.sh`, không dùng thư mục /tmp cố định. Thứ tự đúng runbook
`docs/ops/runbook-openclaw-hook.md` mục «Mã album»: thử bộ chiếu → build → sao lưu →
tiền kiểm → cài → khởi động lại.

```bash
cd ~/dev/onehub-invest-zcode

# 1.0. Dựng và build CẢ HAI bản trong thư mục tạm (mã nguồn + dist), theo khuôn phép đo:
. collector/openclaw/tests/hoi-phien/dung.sh
TAM="$(cd collector/openclaw/tests/ma-album && . ./dung-tu-patch.sh && tam_that vhz3-cai)"
hp_dung  "$TAM/ban-vu"  "$PWD/collector/openclaw/hoi-phien-s03-extension.patch"
hp_dung  "$TAM/ban-goc" khong
build_tu_patch "$TAM/ban-vu" && build_tu_patch "$TAM/ban-goc"

# 1.1. Kiểm dist vừa build trước khi cài:
#   - monitor còn albumMeta, còn pluginHooks, còn SuppressMessageReceivedHooks;
#   - KHÔNG nhập gói @openclaw ra ngoài:
E1_CHI_KIEM_DIST="$TAM/ban-vu/extensions/zalouser/dist" \
  bash collector/openclaw/tests/ma-album/chay-extension.sh

# 1.2. So dist vừa build với bản chỉ có mã album — bắt buộc THOÁT 0 trước khi cài
#      (tối 29/12 cặp dist này thoát 0):
node collector/openclaw/tests/hoi-phien/so-dist.mjs \
  "$TAM/ban-vu/extensions/zalouser/dist" "$TAM/ban-goc/extensions/zalouser/dist"

# 1.3. So dist bản chỉ có mã album với bản ĐANG CHẠY — biết mình đang đứng ở đâu:
node collector/openclaw/tests/hoi-phien/so-dist.mjs \
  "$TAM/ban-goc/extensions/zalouser/dist" ~/.openclaw/extensions/zalouser/dist

# 1.4. SAO LƯU đúng chỗ bản đang chạy (bản đang chạy nằm ở
#      ~/.openclaw/extensions/zalouser/dist — không phải ~/dev/openclaw/dist):
BAK=~/.openclaw/extensions/zalouser/dist.bak-vhz3-$(date +%Y%m%d-%H%M%S)
cp -R ~/.openclaw/extensions/zalouser/dist "$BAK"
ls ~/.openclaw/extensions/zalouser/dist.bak-vhz3-*   # sổ sao lưu

# 1.5. CÀI — chỉ thay dist, KHÔNG chép openclaw.plugin.json:
rm -rf ~/.openclaw/extensions/zalouser/dist.dist-moi  # dọn chỗ nếu còn
cp -R "$TAM/ban-vu/extensions/zalouser/dist" ~/.openclaw/extensions/zalouser/dist

# 1.6. Kiểm ngay sau khi chép, trước khi khởi động lại:
node collector/openclaw/tests/hoi-phien/so-dist.mjs \
  ~/.openclaw/extensions/zalouser/dist "$TAM/ban-vu/extensions/zalouser/dist"   # thoát 0
node collector/openclaw/tests/hoi-phien/so-dist.mjs \
  ~/.openclaw/extensions/zalouser/dist "$BAK"                                   # phải KHÁC (thoát 1)

# 1.7. KHỞI ĐỘNG LẠI GATEWAY — CHỈ KHI MẠNH CHO LỜI RIÊNG NGAY LÚC LÀM,
#      đúng MỘT lần, theo khuôn runbook:
launchctl kickstart -k "gui/$(id -u)/ai.openclaw.gateway"
```

## 2. Số chạy thử (bản vá mới, patch tại commit `ffde3f963e7f0902d2d66b809f7f85aa62792fb2`)

Sáu chế độ trên bản vá mới (chạy 03:00–04:30 ngày 30/12, tránh khung 22:00–02:55;
`tu-noi-lai`/`mat-phien`/`nhat-ky` chạy lại trên commit patch cuối):

- `chay.sh tu-noi-lai` — «VHZ3-AC-1 đạt: 33 ca», «hai ca thật 29/12 đạt: 7 dạng»,
  «hỏng giữa chừng đạt: 12 ca», bản phá nuốt-kho đỏ đúng 4/4 ca.
- `chay.sh mat-phien` — «VHZ3-AC-2 đạt: 7 ca», «ba tình huống chồng nhau đạt: 4 phép thử»,
  hai bản phá đỏ đúng câu; số lần đăng nhập từng ca bằng bản trước vòng.
- `chay.sh nhat-ky` — «VHZ3-AC-3 đạt», «mười dạng đạt», chiều đỏ 10/10 + hai bản phá đỏ
  đúng câu (lệnh trạng thái trên bản gateway đang dùng là phần LL chấm).
- `chay.sh cho-khac` — «VHZ3-AC-4 đạt: 20 ca», hai bản phá đỏ đúng câu; bộ test có sẵn
  của plugin trên bản đã vá: 232 đạt, 0 đỏ, 0 tệp không nạp được.
- `chay.sh khoa-gui` — «VHZ3-AC-5 đạt: 7 lớp».
- `chay.sh dien-tap` — «VHZ3-AC-6 đạt», chiều đỏ đúng câu, lùi xong `diff -r` rỗng.
- Test đơn vị `zalo-js.session-query.test.ts` — 16/16 (mỗi hàng bảng quyết định một ca).
- Ghi kho lúc khoẻ: «kênh khoẻ 60 phút: ghi kho phiên 0 lần (trước vòng 0)» — bằng bản
  trước vòng, hết lỗi 61 lần/giờ của bản vá trước.
- Bộ test có sẵn của plugin (shard zalo): 232/232 trên bản vá, nền trước vá 216/216.

## 3. Sao lưu trước

Mục 1.4: `dist.bak-vhz3-<giờ>` ngay cạnh dist đang chạy, trong
`~/.openclaw/extensions/zalouser/`. KHÔNG sao lưu từ `~/dev/openclaw/dist` — bản đang
chạy nằm ở `~/.openclaw/extensions/zalouser/dist`.

## 4. Cách lùi

```bash
rm -rf ~/.openclaw/extensions/zalouser/dist
cp -R "$BAK" ~/.openclaw/extensions/zalouser/dist
node collector/openclaw/tests/hoi-phien/so-dist.mjs \
  ~/.openclaw/extensions/zalouser/dist "$BAK"     # thoát 0
# rồi khởi động lại gateway đúng một lần — cũng cần lời riêng của Mạnh lúc làm.
```

Lùi xong `diff -r` với bản sao lưu phải rỗng (đối chiếu thêm bằng `so-dist.mjs`, thoát 0).

## 5. Lệnh kiểm sau (năm điều đã dùng hai lần ngày 29/12)

1. `openclaw gateway call health --json` — kênh zalouser `linked=true`, `running=true`,
   `lifecycle=ready`, không `lastError`.
2. `~/.openclaw/logs/oneinvest-zalo-pipe.log` — dòng `heartbeat zalouser up accs=1/1`
   và dòng gửi ra nhóm kiểu `post 202 … accepted` đầu tiên sau lúc cài.
3. `openclaw gateway call channels.status --json` — `restartPending=false`,
   `reconnectAttempts=0`, không trạng thái đóng băng.
4. Nhật ký bộ canh hai lượt kế tiếp đều «ok».
5. `node collector/openclaw/tests/hoi-phien/so-dist.mjs ~/.openclaw/extensions/zalouser/dist "$TAM/ban-vu/extensions/zalouser/dist"` — thoát 0 (bản đang chạy đúng bản vá).

Sau cài, đếm 14 ngày theo hợp đồng: mỗi lần kết nối đóng phải có «kênh lên» hoặc dòng
«mất phiên»/«chưa hỏi được phiên» trong 2 phút; đếm riêng số lần đóng mang mã 1000,
so với 10 lần của 35 ngày trước.

## Điều kiện phải lùi

- Kênh không lên lại trong 15 phút sau khởi động lại (health vẫn `running=false`).
- Bộ canh hai lượt kế tiếp không «ok».
- Nhịp báo 15 phút không `accs=1/1`.
Lùi theo mục 4, báo ngay trên kênh.

## Khung giờ cài đề xuất

Cài trong khung ít việc đêm, sau 03:00 và trước 06:00 (tránh khung bộ canh và nhịp chạy
đêm 22:00–02:55 của máy), hoặc ban ngày có người canh. Tránh giờ đông tin nhóm (giờ
làm việc) để khoảng chờ khởi động lại không rơi vào lúc kênh đang nhận bài dày.

## Hai điều bắt buộc

- **Khởi động lại gateway cần lời riêng của Mạnh ngay lúc làm** — cả lúc cài lẫn lúc lùi.
- **Bản vá không cứu ca phiên bị máy chủ đẩy ra** — ca ấy chỉ có quét QR.

## Sau khi cài xong

Lời thường trực «kênh S03 đứt mà phiên còn thì mở riêng kênh» của Mạnh (29/12,
`~/.config/onehub/s03-mo-lai/quy-tac-mo-lai.md`) **hết hiệu lực** — bộ hẹn vá gốc tự nối
kênh, không cần và không được gọi `channels.start` tay theo quy tắc cũ nữa.
