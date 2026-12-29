# Hồ sơ áp — VHZ3 vá gốc bộ hẹn khởi động lại

Bản vá: `collector/openclaw/hoi-phien-s03-extension.patch`, chồng lên bản vá mã album
`collector/openclaw/ma-album-s03-extension.patch`. Cài là **chỉ thay
`~/.openclaw/extensions/zalouser/dist`**; KHÔNG chép `openclaw.plugin.json` (bản trong
thư mục dựng thiếu khoá `pluginHooks` mà máy đang dùng — đã so hai tệp khác nhau).

> Chỉ chạy khi Mạnh cho lời riêng ngay lúc làm — việc cài và khởi động lại gateway cần
> lời riêng, chữ ký Cổng Bằng chứng không phủ.

## 1. Lệnh áp

Mục 1 chạy trong MỘT phiên `bash` (dung.sh cần bash; dán vào zsh không thấy
dung-tu-patch.sh), có `set -e` để hỏng giữa chừng thì dừng. Không cài trong khung bộ
canh đang chạy dở. Thư mục dựng dùng `tam_that` như `dung-tu-patch.sh`, không dùng thư
mục /tmp cố định. Cuối mục 1 in đường `TAM` và `BAK` — bước kiểm sau và bước lùi dùng
chúng từ cửa sổ khác.

So với runbook `docs/ops/runbook-openclaw-hook.md` mục «Mã album» (sáu bước: thử bộ
chiếu → build → sao lưu → tiền kiểm → cài → khởi động lại):

- **Giữ**: build từ tệp `.patch` trong thư mục tạm; sao lưu trước; chỉ khởi động lại
  khi Mạnh cho lời riêng ngay lúc làm, đúng một lần; kiểm hai phía sau cài.
- **Bỏ phép thử bộ chiếu và tiền kiểm hai lượt cách ≥60 phút**: VHZ3 không đụng
  `media`/mã album (bản vá chỉ thêm hàm hỏi phiên; mã album đã có trong bản đang chạy),
  không có hành vi mới cần hai lượt quan sát trên máy thật — thay bằng `so-dist.mjs`
  so ba cặp dist ở 1.2–1.4 và `chay-extension.sh` kiểm dist build ở 1.1.
- **Thêm sau khi chép dist**: `openclaw plugins registry --refresh` và
  `openclaw config validate` (mục 1.6) để gateway nạp lại bản ghi plugin và xác nhận
  cấu hình còn hợp lệ trước khi khởi động lại.

```bash
bash <<'HUONG_DAN'
set -e
cd ~/dev/onehub-invest-zcode

# 1.0. Dựng và build CẢ HAI bản trong thư mục tạm (mã nguồn + dist):
. collector/openclaw/tests/hoi-phien/dung.sh
. collector/openclaw/tests/ma-album/dung-tu-patch.sh
TAM="$(tam_that vhz3-cai)"
hp_dung  "$TAM/ban-vu"  "$PWD/collector/openclaw/hoi-phien-s03-extension.patch"
hp_dung  "$TAM/ban-goc" khong
build_tu_patch "$TAM/ban-vu"
build_tu_patch "$TAM/ban-goc"

# 1.1. Kiểm dist vừa build trước khi cài:
#   - monitor còn albumMeta, còn pluginHooks, còn SuppressMessageReceivedHooks;
#   - KHÔNG nhập gói @openclaw ra ngoài:
E1_CHI_KIEM_DIST="$TAM/ban-vu/extensions/zalouser/dist" \
  bash collector/openclaw/tests/ma-album/chay-extension.sh

# 1.2. Bản CHỈ CÓ MÃ ALBUM so với bản ĐANG CHẠY — phải GIỐNG MÃ CHẠY (thoát 0).
#      Điều kiện bắt buộc trước khi cài: bằng này chứng minh bản đang chạy đúng nền
#      mã album mà bản vá được dựng để chồng lên:
node collector/openclaw/tests/hoi-phien/so-dist.mjs \
  "$TAM/ban-goc/extensions/zalouser/dist" ~/.openclaw/extensions/zalouser/dist

# 1.3. Bản CÓ VÁ so với bản chỉ có mã album — phải KHÁC (thoát 1): bằng này chứng minh
#      tệp vá có mặt trong dist mới:
node collector/openclaw/tests/hoi-phien/so-dist.mjs \
  "$TAM/ban-vu/extensions/zalouser/dist" "$TAM/ban-goc/extensions/zalouser/dist" \
  && { echo "1.3 SAI: bản vá trùng bản không vá"; exit 1; }

# 1.4. SAO LƯU đúng chỗ bản đang chạy (bản đang chạy nằm ở
#      ~/.openclaw/extensions/zalouser/dist — không phải ~/dev/openclaw/dist):
BAK=~/.openclaw/extensions/zalouser/dist.bak-vhz3-$(date +%Y%m%d-%H%M%S)
cp -R ~/.openclaw/extensions/zalouser/dist "$BAK"
ls "$BAK"

# 1.5. CÀI — chỉ thay dist, KHÔNG chép openclaw.plugin.json. Chép vào tên mới rồi đổi
#      tên, nối && để hỏng giữa chừng thì dừng (cp vào dist đang có sẽ tạo dist/dist):
rm -rf ~/.openclaw/extensions/zalouser/dist.moi-vhz3
cp -R "$TAM/ban-vu/extensions/zalouser/dist" ~/.openclaw/extensions/zalouser/dist.moi-vhz3 \
  && rm -rf ~/.openclaw/extensions/zalouser/dist \
  && mv ~/.openclaw/extensions/zalouser/dist.moi-vhz3 ~/.openclaw/extensions/zalouser/dist

# 1.6. Kiểm ngay sau khi chép, trước khi khởi động lại:
node collector/openclaw/tests/hoi-phien/so-dist.mjs \
  ~/.openclaw/extensions/zalouser/dist "$TAM/ban-vu/extensions/zalouser/dist"   # thoát 0
node collector/openclaw/tests/hoi-phien/so-dist.mjs \
  ~/.openclaw/extensions/zalouser/dist "$BAK"                                   # phải KHÁC (thoát 1)
openclaw plugins registry --refresh
openclaw config validate

# 1.7. KHỞI ĐỘNG LẠI GATEWAY — CHỈ KHI MẠNH CHO LỜI RIÊNG NGAY LÚC LÀM,
#      đúng MỘT lần, theo khuôn runbook:
launchctl kickstart -k "gui/$(id -u)/ai.openclaw.gateway"

echo "TAM=$TAM"
echo "BAK=$BAK"
HUONG_DAN
```

## 2. Số chạy thử (bản vá mới, patch tại commit `177c3f14c91a31dbbe7059bcaf8b7657976a4d9a`)

Sáu chế độ trên đúng bản vá cuối, giờ lấy từ tệp output đo (ngày 30/12): lượt đầu
03:02 `mat-phien` đỏ hai ca — ca 5b thiếu dòng nhật ký khi hết vòng, và ca lượt cũ xong
muộn kết luận not-linked khi kênh đã lên; đã sửa: nhánh hết vòng ghi dòng mất phiên,
đường api-bị-thay ở lượt đầu vòng luôn hỏi lại. Sau gộp phép đo mới `f958fa824` (ca
«lượt hỏi vừa tự đăng nhập xong muộn») đưa bước đăng nhập vào đầu mỗi lượt vòng, thêm
hai ca test đơn vị; lượt cuối 03:41–03:45 mọi chế độ thoát 0:

- `chay.sh tu-noi-lai` — «VHZ3-AC-1 đạt: 33 ca», «hai ca thật 29/12 đạt: 7 dạng»,
  «hỏng giữa chừng đạt: 12 ca», bản phá nuốt-kho đỏ đúng 4/4 ca,
  «kênh khoẻ 60 phút: ghi kho phiên 0 lần (trước vòng 0)».
- `chay.sh mat-phien` — «VHZ3-AC-2 đạt: 7 ca», «ba tình huống chồng nhau đạt: 4 phép thử»,
  hai bản phá đỏ đúng câu; số lần đăng nhập từng ca bằng bản trước vòng.
- `chay.sh nhat-ky` — «VHZ3-AC-3 đạt», «mười dạng đạt», chiều đỏ 10/10 + hai bản phá đỏ
  đúng câu (lệnh trạng thái trên bản gateway đang dùng là phần LL chấm).
- `chay.sh cho-khac` — «VHZ3-AC-4 đạt: 20 ca», hai bản phá đỏ đúng câu; bộ test có sẵn
  của plugin trên bản đã vá: 232 đạt, 0 đỏ, 0 tệp không nạp được.
- `chay.sh khoa-gui` — «VHZ3-AC-5 đạt: 7 lớp».
- `chay.sh dien-tap` — «VHZ3-AC-6 đạt», chiều đỏ đúng câu, lùi xong `diff -r` rỗng.
- Test đơn vị `zalo-js.session-query.test.ts` — 18/18 (mỗi hàng bảng quyết định một ca,
  thêm ca đăng nhập lại lượt hai quá giờ → unknown qua-gio trong 12 giây, và ca lượt A
  vừa tự đăng nhập xong muộn khi kênh đã lên → linked, không đăng nhập thêm).
- Ghi kho lúc khoẻ: «ghi kho phiên 0 lần (trước vòng 0)» — bằng bản trước vòng.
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
openclaw plugins registry --refresh
# rồi khởi động lại gateway đúng một lần — cũng cần lời riêng của Mạnh lúc làm.
```

Lùi xong `diff -r` với bản sao lưu phải rỗng (đối chiếu thêm bằng `so-dist.mjs`, thoát 0).

## 5. Lệnh kiểm sau (năm điều đã dùng hai lần ngày 29/12)

1. `openclaw gateway call health --json` — kênh zalouser `linked=true`, `running=true`,
   `lifecycle=ready`, không `lastError`.
2. `~/.openclaw/logs/oneinvest-zalo-pipe.log` — dòng `heartbeat zalouser up accs=1/1`
   và dòng hook đẩy bài vào cổng nhận tin của máy kiểu `post 202 … accepted` đầu tiên
   sau lúc cài (dòng này của đường ống nhận bài trên máy, không phải tin gửi ra nhóm).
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
`~/.config/onehub/s03-mo-lai/quy-tac-mo-lai.md`) chỉ hết hiệu lực **sau khi** kênh đã
lên bằng bản mới và cả năm điều kiểm ở mục 5 đều đạt. Nếu phải lùi theo mục «Điều kiện
phải lùi» thì lời ấy **còn nguyên**, quay lại dùng như trước khi cài.
