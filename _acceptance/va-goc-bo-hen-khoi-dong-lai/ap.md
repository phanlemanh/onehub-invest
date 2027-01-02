# Hồ sơ áp — VHZ3 vá gốc bộ hẹn khởi động lại

Bản vá: `collector/openclaw/hoi-phien-s03-extension.patch`, chồng lên bản vá mã album
`collector/openclaw/ma-album-s03-extension.patch`. Cài là **chỉ thay
`~/.openclaw/extensions/zalouser/dist`**; KHÔNG chép `openclaw.plugin.json` (bản trong
thư mục dựng thiếu khoá `pluginHooks` mà máy đang dùng — đã so hai tệp khác nhau).

> Chỉ chạy khi Mạnh cho lời riêng ngay lúc làm — việc cài và khởi động lại gateway cần
> lời riêng, chữ ký Cổng Bằng chứng không phủ.

## 0. Kiểm trước — `kiem-truoc.sh` (chỉ đọc)

Chạy từ checkout chính `~/dev/onehub-invest`, đứng ở `main` đã có PR này. Hai lượt cách nhau ít nhất 60 phút. Lệnh dùng lại tám điều
kiện của `collector/openclaw/tests/ma-album/tien-kiem.mjs`: cấu hình hợp lệ, monitor còn hai cờ chặn, bộ canh vừa chạy «ok», băm cấu
hình không đổi, tệp vá không thêm đường gửi, 60 phút không có lượt agent dở, `transcript_events` mọi agent không tăng. Riêng điều kiện 6
(so dist từng byte) do bước 1.2 của `cai.sh` làm thay.

```bash
cd ~/dev/onehub-invest && bash _acceptance/va-goc-bo-hen-khoi-dong-lai/kiem-truoc.sh
```

Lượt một báo đỏ điều kiện 4 và 8 vì chưa có mốc, là đúng; chép ba dòng `MAS3_…` nó in ra. Lượt hai:

```bash
MAS3_TR_MOC='<lượt một>' MAS3_TR_MOC_LUC='<lượt một>' MAS3_CFG_SHA='<lượt một>' bash _acceptance/va-goc-bo-hen-khoi-dong-lai/kiem-truoc.sh
```

Lượt hai phải thoát 0. Thoát khác 0 là **KHÔNG cài, KHÔNG khởi động lại**, báo KẸT: khởi động lại khi còn lượt agent dở thì gateway chạy
tiếp lượt ấy. Giữ `MAS3_TR_MOC`, `MAS3_CFG_SHA` của lượt hai cho mục 1b. Lượt hai cách lúc khởi động lại quá 30 phút thì chạy lại.

## 1. Lệnh áp — `cai.sh`

Chỉ cài bản đã gộp vào `main`: `cai.sh` dừng khi checkout chính không ở `main`, khi tệp vá hay bộ dựng sửa dở, khi băm tệp vá khác băm
trong lời giao. Sau đó nó dựng hai bản từ tệp vá trong thư mục tạm, kiểm bản mới còn mã album và hai cờ chặn (`pluginHooks`,
`SuppressMessageReceivedHooks`), kiểm bản đang chạy đúng là bản chỉ có mã album (**lệch thì dừng, chưa đụng gì**), sao lưu
`dist.bak-vhz3-<giờ>` ngay cạnh dist, thay dist, so lại từng tệp, rồi `openclaw plugins registry --refresh` và `openclaw config validate`.
Nó in `MAIN=`, `BAM=`, `TAM=`, `BAK=`. **Tệp này KHÔNG khởi động lại gateway.**

```bash
cd ~/dev/onehub-invest && bash _acceptance/va-goc-bo-hen-khoi-dong-lai/cai.sh '<băm sha256 của tệp vá, ghi trong lời giao>'
```

`cai.sh` in câu «HỎNG SAU BƯỚC 1.5» nghĩa là nó ĐÃ BẮT ĐẦU thay dist — dist trên máy
CÓ THỂ ĐÃ ĐỔI. Gặp câu ấy thì **KHÔNG khởi động lại gateway**, chạy lùi ngay rồi báo LL. Câu ấy in sẵn dòng lệnh lùi
đủ đường dẫn, chép nguyên là chạy được từ thư mục nào cũng được; dòng dưới là cùng lệnh, đứng ở `~/dev/onehub-invest`:

```bash
bash _acceptance/va-goc-bo-hen-khoi-dong-lai/lui.sh '<BAK mà cai.sh đã in ra>'
```

So với runbook `docs/ops/runbook-openclaw-hook.md` mục «Mã album»: bỏ bước thử bộ chiếu, vì bản vá không đụng phần media và mã album.

## 1b. Khởi động lại gateway — khối RIÊNG

> **CHỈ chạy khi Mạnh cho lời riêng ngay lúc làm**, đúng một lần, sau khi mục 0 lượt hai thoát 0:

```bash
BAT=$(date -Iseconds); launchctl kickstart -k "gui/$(id -u)/ai.openclaw.gateway"
```

Rồi lập tệp mốc cho lệnh phán lùi, trong cùng cửa sổ (đặt lại `MAS3_TR_MOC`, `MAS3_CFG_SHA` của lượt hai trước). Lệnh đầu chờ PID hiện,
tối đa 2 phút; quá 2 phút thì để rỗng (runbook, dòng `pidSauBat`):

```bash
P=-; for i in $(seq 1 24); do P=$(launchctl list | awk '/ai.openclaw.gateway$/ {print $1}'); case "$P" in ''|-) P=''; sleep 5;; *) break;; esac; done; echo "PID: ${P:-chưa có sau 2 phút}"
T="$MAS3_TR_MOC" S="$MAS3_CFG_SHA" B="$BAT" P="$P" node -e 'const e=process.env;require("fs").writeFileSync(e.HOME+"/.config/onehub/vhz3/moc.json",JSON.stringify({transcript:JSON.parse(e.T),cfgSha:e.S,batLuc:e.B,pidSauBat:e.P}))'
```

## 2. Số chạy thử (bản vá cuối, tệp vá sha256 `9a5d84b36933f6f446ab0328a76b703e9efe9e5f369ffb7fea960bae7367ea9c`, commit `4907d347c4edc2027d740536e88a1d1fedc0736f`)

Sáu chế độ chạy lại từ 01:28:40 tới 01:32:03 ngày 02/01/2027, mọi chế độ thoát 0. Mã và bộ đo y
hệt sha đã chấm ở vòng 4 (`4328c50396e2bf7e3ade8d74512bc9c0781cfe94`), tệp vá đúng băm trên.

**Sửa sau vòng chấm 4:** bản trước của mục này ghi các số dưới đây vào lượt đo 17:35–17:38 ngày
30/12. Ghi sai: lượt ấy đo bảng 246 ô, bảng 221 ô chỉ có từ 04:36 ngày 31/12. Giám khảo của E7
đã xét bản ghi sai ấy; bản này chưa được chấm lại.

Chỗ mã đổi so với commit `05e51d257`, đều trong hàm hỏi phiên: «mất phiên» chỉ
khi kho trống, hoặc khi bản ghi đang ở kho đúng là bản ghi mà lần đăng nhập vừa bị từ chối đã
dùng. Còn một ca chưa xử, có sẵn ở bản đang chạy: gateway ghi phiên cũ đè lên phiên vừa quét
(dòng sổ 38); dấu hiệu là Ops còn báo mất phiên sau khi quét, cách xử là quét lại. Ghi phiên vào kho hỏng thì in
«kho-loi», phiên bị thay giữa lúc đăng nhập thì in «phien-doi»; một lượt hỏi tự đăng nhập nhiều
nhất một lần. Test đơn vị 37 ca; ngày 30/12 LL đã phá mười điều kiện, chỗ nào cũng có ca đỏ:

- `chay.sh tu-noi-lai` — thoát 0, «VHZ3-AC-1 đạt: 33 ca», hai ca thật 29/12 «7 dạng»,
  «hỏng giữa chừng đạt: 12 ca», bản phá «lỗi tạm mà kết luận mất phiên» đỏ đúng 1/1 ca,
  «kênh khoẻ 60 phút: ghi kho phiên 0 lần (trước vòng 0)».
- `chay.sh mat-phien` — thoát 0, «VHZ3-AC-2 đạt: 7 ca», «chín tình huống chồng nhau đạt:
  18 phép thử», «bảng mốc × việc xen vào đạt: 221 ô, ô nào việc xen vào cũng xảy ra thật, ô nào cũng đỏ được», hai bản phá
  đỏ đúng câu; số lần đăng nhập từng ca bằng bản trước vòng. Câu máy in ấy nói quá ở hai chỗ,
  soát vòng 4 nêu: 60 ô «phiên đã chết» đều đạt nhưng chưa có bản phá nào chứng rằng ô sẽ đỏ khi
  kênh báo nhầm là còn đăng nhập; 40 ô «quét QR xong» không kiểm dấu vết, 3 ô trong đó diễn ra
  khác tên gọi.
- `chay.sh nhat-ky` — thoát 0, «VHZ3-AC-3 đạt», «mười dạng đạt», chiều đỏ 10/10 + hai
  bản phá đỏ đúng câu (lệnh trạng thái trên bản gateway đang dùng là phần LL chấm).
- `chay.sh cho-khac` — thoát 0, «VHZ3-AC-4 đạt: 20 ca», hai bản phá đỏ đúng câu; bộ
  test có sẵn của plugin trên bản đã vá: 253 đạt, 0 đỏ, 0 tệp không nạp được.
- `chay.sh khoa-gui` — thoát 0, «VHZ3-AC-5 đạt: 7 lớp».
- `chay.sh dien-tap` — thoát 0, «VHZ3-AC-6 đạt», chiều đỏ đúng câu, «cài được, lùi về đúng bản đầu»,
  «gateway thật không đổi: cùng PID».
- Test đơn vị `zalo-js.session-query.test.ts` — 37 ca, nằm trong 253 ca trên (mỗi hàng bảng quyết định một ca).
- Ghi kho lúc khoẻ: «ghi kho phiên 0 lần (trước vòng 0)» — bằng bản trước vòng.
- Bộ test có sẵn của plugin (shard zalo): 253/253 trên bản vá, nền trước vá 216/216.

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
cd ~/dev/onehub-invest && bash _acceptance/va-goc-bo-hen-khoi-dong-lai/lui.sh '<BAK mà cai.sh đã in ra>'
```

`lui.sh` in «HỎNG GIỮA LÚC LÙI» nghĩa là dist có thể đã đổi hay đang thiếu: **KHÔNG khởi động lại gateway**, chạy lại đúng dòng lệnh
nó in ra; vẫn hỏng thì dừng và báo LL. Bản sao lưu không bị đụng.

Rồi khởi động lại gateway đúng một lần, CHỈ khi lệnh phán lùi ra «lui-bat-lai» và Mạnh cho lời riêng lúc làm.

Lùi xong `diff -r` với bản sao lưu phải rỗng (đối chiếu thêm bằng `so-dist.mjs`, thoát 0).

Sau khi lùi và khởi động lại: **lập TỆP MỐC MỚI** cho lệnh phán lùi (`batLuc`,
`pidSauBat` của lần bật mới; `transcript`, `cfgSha` giữ nguyên — đặt lại `MAS3_TR_MOC`,
`MAS3_CFG_SHA` của mục 0 trước) rồi **canh lại 30 phút bằng tệp mốc mới**. Dùng mốc cũ
thì `phai-lui.mjs` so với thời điểm trước cài và phán «lui-bat-lai» mãi:

> Chỉ chạy khi Mạnh cho lời riêng ngay lúc làm, đúng một lần:

```bash
BAT=$(date -Iseconds); launchctl kickstart -k "gui/$(id -u)/ai.openclaw.gateway"
P=-; for i in $(seq 1 24); do P=$(launchctl list | awk '/ai.openclaw.gateway$/ {print $1}'); case "$P" in ''|-) P=''; sleep 5;; *) break;; esac; done; echo "PID: ${P:-chưa có sau 2 phút}"
T="$MAS3_TR_MOC" S="$MAS3_CFG_SHA" B="$BAT" P="$P" node -e 'const e=process.env;require("fs").writeFileSync(e.HOME+"/.config/onehub/vhz3/moc.json",JSON.stringify({transcript:JSON.parse(e.T),cfgSha:e.S,batLuc:e.B,pidSauBat:e.P}))'
```

Canh lại 30 phút đầu bằng tệp mốc mới:

```bash
node collector/openclaw/tests/ma-album/phai-lui.mjs ~/.config/onehub/vhz3/moc.json
```

### Cài lại khi máy đã có VHZ3

`cai.sh` chỉ nhận bản đang chạy là bản CHỈ có mã album, nên cài bản mới đè lên bản VHZ3 cũ sẽ dừng. Làm mục 0
trước; lượt hai thoát 0 thì chạy `lui.sh` với bản sao lưu của lần cài trước, rồi `cai.sh` ngay sau. Giữa hai lệnh KHÔNG khởi động lại
gateway: chỉ khởi động lại một lần, sau khi cài xong (mục 1b).

## 5. Lệnh kiểm sau (sáu điều; năm điều đầu đã dùng hai lần ngày 29/12, điều 6 — agent 0 lượt — là bắt buộc)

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

6. **Agent vẫn 0 lượt**: `node collector/openclaw/tests/ma-album/phai-lui.mjs ~/.config/onehub/vhz3/moc.json`, chạy mỗi lượt canh trong 30
   phút đầu. Lệnh so `transcript_events` của mọi agent với mốc trước khi cài. Không tăng là đạt; `chua-ro` là tiếp tục canh.

Sau cài, đếm 14 ngày theo hợp đồng: mỗi lần kết nối đóng phải có «kênh lên» hoặc dòng
«mất phiên»/«chưa hỏi được phiên» trong 2 phút; đếm riêng số lần đóng mang mã 1000,
so với 10 lần của 35 ngày trước.

## Khi có sự cố sau cài: làm theo lệnh phán lùi, không tự quyết

`phai-lui.mjs` ở mục 5.6 trả một trong ba kết quả:

- `dung-goi-Manh` (ưu tiên cao nhất): `transcript_events` tăng, hoặc bộ canh báo bất cứ gì ngoài mất dấu chặn, hoặc không đọc được số.
  **Dừng, KHÔNG lùi rồi bật lại, KHÔNG khởi động lại**, báo KẸT và gọi Mạnh. Bộ canh tắt gateway vì có lượt agent là ca này.
- `lui-bat-lai`: gateway không lên hoặc thoát lại, kết nối đóng trong 15 phút đầu, 30 phút không có `post 202`, bộ canh chỉ báo mất dấu
  chặn. Chạy `lui.sh` (mục 4), rồi xin lời riêng của Mạnh để khởi động lại một lần.
- `chua-ro`: canh tiếp.

Sau một lần lùi và bật lại, lập tệp mốc mới như mục «Cách lùi — `lui.sh`» ghi rồi canh
lại 30 phút bằng tệp mới; dùng mốc cũ sẽ phán sai mãi.

Kênh vẫn `running=false` sau 15 phút, hay nhịp 15 phút không ra `accs=1/1`, mà lệnh trả `chua-ro` thì báo LL; không tự lùi.

## Khung giờ cài đề xuất

Từ 03:00 tới 05:00: dựng và build xong trước khung cấm bộ nặng 05:30–06:30 (`collector/AGENTS.md`), sau nhịp đêm 22:00–02:55. Đêm ít tin
nên «30 phút không có `post 202`» có thể là nhóm im thật; xem nhịp tin cùng giờ đêm trước rồi mới kết luận. Hoặc cài ban ngày, có người
canh, ngoài 14:00–14:45.

## Hai điều bắt buộc

- **Khởi động lại gateway cần lời riêng của Mạnh ngay lúc làm** — cả lúc cài lẫn lúc lùi.
- **Bản vá không cứu ca phiên bị máy chủ đẩy ra** — ca ấy chỉ có quét QR.

## Sau khi cài xong

Lời thường trực «kênh S03 đứt mà phiên còn thì mở riêng kênh» của Mạnh (29/12,
`~/.config/onehub/s03-mo-lai/quy-tac-mo-lai.md`) chỉ hết hiệu lực **sau khi** kênh đã
lên bằng bản mới và cả sáu điều kiểm ở mục 5 đều đạt (điều 6 — agent 0 lượt — là bắt buộc). Nếu phải lùi theo mục «Khi có sự cố sau cài: làm theo lệnh phán lùi, không tự quyết» thì lời ấy **còn nguyên**, quay lại dùng như trước khi cài.
