# Hồ sơ áp — VHZ3 vá gốc bộ hẹn khởi động lại

Bản vá: `collector/openclaw/hoi-phien-s03-extension.patch`, chồng lên bản vá mã album
`collector/openclaw/ma-album-s03-extension.patch`. Cài là **chỉ thay
`~/.openclaw/extensions/zalouser/dist`**; KHÔNG chép `openclaw.plugin.json` (bản trong
thư mục dựng thiếu khoá `pluginHooks` mà máy đang dùng — đã so hai tệp khác nhau).

> Chỉ chạy khi Mạnh cho lời riêng ngay lúc làm — việc cài và khởi động lại gateway cần
> lời riêng, chữ ký Cổng Bằng chứng không phủ.

## 1. Lệnh áp — `cai.sh`

Tệp `_acceptance/va-goc-bo-hen-khoi-dong-lai/cai.sh` (do LL viết, đã soát): dựng hai
bản từ tệp vá trong thư mục tạm (`tam_that`), `build_tu_patch` cả hai, kiểm dist build
(còn mã album, còn `pluginHooks`/`SuppressMessageReceivedHooks`, không nhập gói
`@openclaw` ra ngoài), so `ban-goc` với bản đang chạy — **lệch nền thì dừng ở bước này,
chưa đụng gì** — so `ban-va` với `ban-goc` phải khác, sao lưu `dist.bak-vhz3-<giờ>` ngay
cạnh dist (so lại từng tệp), chép vào `dist.moi-vhz3` rồi đổi tên thành `dist` (hỏng
giữa chừng thì dừng), kiểm sau thay, rồi `openclaw plugins registry --refresh` +
`openclaw config validate`. **KHÔNG khởi động lại gateway trong tệp này**; in `TAM=` và
`BAK=` để bước kiểm sau và bước lùi dùng từ cửa sổ khác.

Mặc định đích cài là bản thật (`~/.openclaw/extensions/zalouser`). So với runbook
`docs/ops/runbook-openclaw-hook.md` mục «Mã album»: giữ build từ tệp vá trong thư mục
tạm, sao lưu trước, khởi động lại đúng một lần khi Mạnh cho lời; bỏ thử bộ chiếu và
tiền kiểm hai lượt vì bản vá không đụng phần media và phần mã album — thay bằng ba cặp
`so-dist.mjs` và `chay-extension.sh` kiểm dist build.

```bash
cd ~/dev/onehub-invest-zcode
bash _acceptance/va-goc-bo-hen-khoi-dong-lai/cai.sh
# in TAM=… và BAK=… ; thoát 0 khi đã thay dist xong, CHƯA khởi động lại.
```

## 1b. Khởi động lại gateway — khối RIÊNG

> **CHỈ chạy khi Mạnh cho lời riêng ngay lúc làm**, đúng một lần:

```bash
launchctl kickstart -k "gui/$(id -u)/ai.openclaw.gateway"
```

## 2. Số chạy thử (bản vá `177c3f14c91a31dbbe7059bcaf8b7657976a4d9a` — LL NHẬN, không sửa thêm)

Sáu chế độ trên đúng bản vá cuối, giờ lấy từ tệp output đo (ngày 30/12): lượt đầu
03:02 `mat-phien` đỏ hai ca — ca 5b thiếu dòng nhật ký khi hết vòng, và ca lượt cũ xong
muộn kết luận not-linked khi kênh đã lên; đã sửa: nhánh hết vòng ghi dòng mất phiên,
đường api-bị-thay ở lượt đầu vòng luôn hỏi lại. Sau gộp phép đo mới `f958fa824` (ca
«lượt hỏi vừa tự đăng nhập xong muộn») đưa bước đăng nhập vào đầu mỗi lượt vòng, thêm
hai ca test đơn vị; lượt cuối 03:41–03:45 mọi chế độ thoát 0:

- `chay.sh tu-noi-lai` — «VHZ3-AC-1 đạt: 33 ca», «hai ca thật 29/12 đạt: 7 dạng»,
  «hỏng giữa chừng đạt: 12 ca», bản phá nuốt-kho đỏ đúng 4/4 ca,
  «kênh khoẻ 60 phút: ghi kho phiên 0 lần (trước vòng 0)».
- `chay.sh mat-phien` — «VHZ3-AC-2 đạt: 7 ca», «ba tình huống chồng nhau đạt: 5 phép thử»,
  hai bản phá đỏ đúng câu; số lần đăng nhập từng ca bằng bản trước vòng.
- `chay.sh nhat-ky` — «VHZ3-AC-3 đạt», «mười dạng đạt», chiều đỏ 10/10 + hai bản phá đỏ
  đúng câu (lệnh trạng thái trên bản gateway đang dùng là phần LL chấm).
- `chay.sh cho-khac` — «VHZ3-AC-4 đạt: 20 ca», hai bản phá đỏ đúng câu; bộ test có sẵn
  của plugin trên bản đã vá: 234 đạt, 0 đỏ, 0 tệp không nạp được.
- `chay.sh khoa-gui` — «VHZ3-AC-5 đạt: 7 lớp».
- `chay.sh dien-tap` — «VHZ3-AC-6 đạt», chiều đỏ đúng câu, lùi xong `diff -r` rỗng.
- Test đơn vị `zalo-js.session-query.test.ts` — 18/18 (mỗi hàng bảng quyết định một ca,
  thêm ca đăng nhập lại lượt hai quá giờ → unknown qua-gio trong 12 giây, và ca lượt A
  vừa tự đăng nhập xong muộn khi kênh đã lên → linked, không đăng nhập thêm).
- Ghi kho lúc khoẻ: «ghi kho phiên 0 lần (trước vòng 0)» — bằng bản trước vòng.
- Bộ test có sẵn của plugin (shard zalo): 234/234 trên bản vá, nền trước vá 216/216.

## 3. Sao lưu trước

`cai.sh` làm sẵn (mục 1.4): `dist.bak-vhz3-<giờ>` ngay cạnh dist đang chạy, trong
`~/.openclaw/extensions/zalouser/`, kèm `diff -r` so lại từng tệp. KHÔNG sao lưu từ
`~/dev/openclaw/dist` — bản đang chạy nằm ở `~/.openclaw/extensions/zalouser/dist`.

## 4. Cách lùi — `lui.sh`

Tệp `_acceptance/va-goc-bo-hen-khoi-dong-lai/lui.sh` (do LL viết, đã soát): kiểm đường
bản sao lưu có thật TRƯỚC khi đụng gì (thiếu thì dừng, chưa đụng gì), chép vào
`dist.lui-vhz3`, so từng tệp, rồi đổi tên thành `dist`, so lại, `registry --refresh` +
`config validate`. KHÔNG khởi động lại gateway trong tệp này.

```bash
cd ~/dev/onehub-invest-zcode
bash _acceptance/va-goc-bo-hen-khoi-dong-lai/lui.sh '<BAK mà cai.sh đã in ra>'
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
5. `node collector/openclaw/tests/hoi-phien/so-dist.mjs ~/.openclaw/extensions/zalouser/dist <TAM mà cai.sh in ra>/ban-va/extensions/zalouser/dist` — thoát 0 (bản đang chạy
   đúng bản vá; TAM là đường cụ thể cai.sh in ra lúc cài, chép nguyên đường đó).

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
