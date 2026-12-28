# Bộ đẩy cảnh báo (VH1, VH1b) — runbook

Bộ đẩy `scripts/canh-bao-day.mjs` chạy mỗi 5′ trên máy thu (launchd `com.oneinvest.canh-bao-day`). Mỗi lượt nó đọc log của làn
thu, xét bảng điều kiện (S03 đứng, Postgres không nghe, facts cũ, model hỏng, tiền model gần trần, AUTH FAIL, job hỏng), rồi gửi `repository_dispatch`
tới kho riêng tư `phanlemanh/onehub-canh-bao` — kho chỉ để nhận cảnh báo (VH17). Workflow ở kho đó mở, nhắc, đóng issue nhãn
`canh-bao`, mỗi khoá một issue. Bộ đẩy từ chối gửi tới kho điều phối (thoát 4, dòng «kho điều phối bị cấm»): token gửi dispatch có
quyền ghi nội dung kho đích, nên kho đích chỉ được là kho không chứa gì khác. Bộ đẩy không gửi gì qua Zalo, OpenClaw hay kênh chat
nào (luật 8).

| Mảnh | Tệp |
|---|---|
| Bộ cài lịch | `scripts/canh-bao-day/cai.mjs` (`ve`, `cai`, `go`, `kiem`, `xuat-workflow`) |
| Kho nhận (đích gửi) | hằng `KHO_MAC_DINH` trong `scripts/lib/canh-bao/gui.mjs` |
| Bọc token (launchd gọi tệp này) | `scripts/canh-bao-day/cai-boc.mjs` |
| Workflow kho riêng tư | `scripts/canh-bao-day/cai-workflow.yml` → `.github/workflows/canh-bao.yml` |
| Bộ xử lý của workflow | `scripts/canh-bao-day/cai-xu-ly.mjs` → `.github/canh-bao/xu-ly.mjs` |
| Log | `pipeline/logs/canh-bao-day.log` |
| Trạng thái | `state/canh-bao-day.json` |

## Token — việc của Mạnh

Agent không tạo, không đọc, không in và không cầm token. Mạnh làm cả ba bước dưới đây.

1. **Tạo** trên GitHub: Settings → Developer settings → Fine-grained tokens → Generate new token.
   - Repository access: **Only select repositories** → chỉ `phanlemanh/onehub-canh-bao` (kho nhận). Sau khi tạo, đọc lại trên
     trang token: số kho đã chọn phải là 1.
   - Repository permissions: **Contents: Read and write** (gửi `repository_dispatch` đòi quyền này), **Issues: Read-only**,
     **Metadata: Read-only**. Mọi quyền khác để No access.
   - Đặt hạn dùng; ghi ngày hết hạn vào lịch để thay trước hạn.
2. **Cất** trên máy thu ở `~/.config/onehub/canh-bao-day.token`, một dòng, quyền `0600`, chủ là người dùng chạy launchd:

   ```bash
   mkdir -p ~/.config/onehub && chmod 700 ~/.config/onehub
   ```

   Dán token vào tệp bằng trình soạn của Mạnh, rồi:

   ```bash
   chmod 600 ~/.config/onehub/canh-bao-day.token
   ```

   Bọc từ chối chạy (thoát 5, log một dòng nêu lỗi, không giá trị) khi tệp vắng, quyền khác `0600` hoặc chủ khác.
3. **Thu hồi** khi gỡ hẳn, khi lộ hoặc khi thay: GitHub → Fine-grained tokens → chọn token → Revoke. Thu hồi xong thì bộ đẩy báo
   lỗi gửi (thoát 4) tới khi có token mới.

Phép thử quyền của token đang dùng (người vận hành chạy, chỉ trỏ ĐƯỜNG tệp):

```bash
CANH_BAO_TOKEN_TEP=~/.config/onehub/canh-bao-day.token node scripts/canh-bao-day/cai-boc.mjs --kiem-quyen
```

Bốn dòng rồi `kiem-quyen: ĐẠT` (thoát 0): đọc kho điều phối 404; gửi dispatch tới kho điều phối 404 hoặc 403; tạo blob ở kho điều
phối 404 hoặc 403; gửi dispatch loại `kiem-quyen` tới kho nhận 204 (loại này không kích workflow, không mở issue). Lệch hay không
đọc được mã HTTP → thoát 6, dòng `kiem-quyen: LỆCH — …` gọi tên phép thử lệch.

Token cũ đã thu hồi chưa — chạy trên tệp token cũ Mạnh giữ riêng, mong `token đã thu hồi` (HTTP 401, thoát 0):

```bash
CANH_BAO_TOKEN_TEP=~/.config/onehub/canh-bao-day.token.cu node scripts/canh-bao-day/cai-boc.mjs --kiem-thu-hoi
```

Plist chỉ mang ĐƯỜNG tệp token (`CANH_BAO_TOKEN_TEP`), không mang giá trị. Bọc đặt `GH_TOKEN` chỉ cho tiến trình con.

## Cài, kiểm, gỡ — việc của ZV qua tin GIAO của LL

Chỉ chạy sau khi PR gộp, từ checkout chính `~/dev/onehub-invest` ở `main`, và có lời riêng của Mạnh cho plist mới. Thứ tự và
lệnh kiểm đầy đủ: `_acceptance/trien-khai-canh-bao-day/ho-so-ap.md`.

```bash
node scripts/canh-bao-day/cai.mjs ve [--node ~/.local/bin/node]
```

In plist sẽ cài, không ghi gì. Đường node trong plist lấy như `command -v node`: node đầu tiên trên PATH, giữ nguyên symlink
(trên máy thu là `~/.local/bin/node`). `--node <đường>` chỉ thẳng node, thắng PATH. Đường mang số phiên bản (`node-v24.21.0`,
`v24.21.0` của nvm, `24.21.0` của Cellar) bị từ chối, thoát 2: nâng node rồi xoá bản cũ thì job chết.

```bash
node scripts/canh-bao-day/cai.mjs cai [--node ~/.local/bin/node]
```

Ghi `~/Library/LaunchAgents/com.oneinvest.canh-bao-day.plist` (0600), `plutil -lint`, `launchctl bootstrap`. Từ chối (thoát 2)
khi gốc không phải checkout chính ở `main`, tệp token chưa có, không tìm thấy node, `--node` không chạy được, hay đường node
mang số phiên bản — từ chối trước khi ghi tệp nào hay gọi `launchctl`.

```bash
node scripts/canh-bao-day/cai.mjs kiem
```

Báo job đã nạp chưa, dòng log cuối kèm số phút, và đường node của plist đã cài (`ProgramArguments[0]`):
`node: <đường> — ổn định` (thoát 0 khi job đã nạp), `— HỎNG: không chạy được`, `— mang số phiên bản`, hay `plist: vắng`. Ba dạng
sau thoát 1 kèm dòng `chạy lại cai`, kể cả khi `launchctl print` báo đã nạp — «đã nạp» không có nghĩa job chạy được.

```bash
node scripts/canh-bao-day/cai.mjs go
```

`launchctl bootout`, kiểm bằng `launchctl print` rằng job đã gỡ (còn nạp thì thoát 1, chưa xoá gì), rồi xoá plist và tệp
trạng thái; giữ log và giữ tệp token. `go --xoa-token` xoá thêm tệp token. Gỡ hẳn thì thu
hồi token trên GitHub (mục Token, bước 3).

## Nâng node trên máy thu

Máy thu dùng `~/.local/bin/node → ~/.local/node/bin/node`, `~/.local/node → node-v<phiên bản>`. Nâng node là đổi symlink
`~/.local/node` sang bản mới rồi xoá bản cũ. Plist cài từ VH15 trở đi mang `~/.local/bin/node` nên vẫn chạy sau khi nâng; plist
cài trước VH15 mang đường đã giải (`…/node-v24.21.0/bin/node`) nên chết ngay khi bản cũ bị xoá.

1. Nâng xong, chạy:

   ```bash
   node scripts/canh-bao-day/cai.mjs kiem
   ```

2. Dòng node in `— ổn định`: xong, không làm gì thêm.
3. Dòng node khác `ổn định` (`HỎNG: không chạy được`, `mang số phiên bản`, hay `plist: vắng`): chạy lại `cai` từ checkout chính ở
   `main` — cùng quy trình mục trên, ZV qua tin GIAO của LL sau lời riêng của Mạnh:

   ```bash
   node scripts/canh-bao-day/cai.mjs cai
   ```

   PATH của shell mở đầu bằng đường mang số phiên bản (lệnh trên từ chối, thoát 2) thì chỉ thẳng symlink ổn định:

   ```bash
   node scripts/canh-bao-day/cai.mjs cai --node ~/.local/bin/node
   ```

4. Chạy lại `kiem`: dòng node phải `— ổn định`, và trong 5′ log có thêm một dòng `canh-bao-boc: lượt xong mã N`.

## Workflow ở kho riêng tư

```bash
node scripts/canh-bao-day/cai.mjs xuat-workflow --dich <bản sao onehub-canh-bao>
```

Chép hai tệp vào bản sao, không commit, không đẩy. Người vận hành commit và đẩy lên kho nhận `phanlemanh/onehub-canh-bao`. Workflow chỉ
kích bởi `repository_dispatch` loại `canh-bao`, quyền `issues: write` + `contents: read`, chỉ dùng `GITHUB_TOKEN` của lượt chạy.
Lùi: xoá hai tệp đó trong kho riêng tư.

Bộ xử lý ở kho nhận có danh sách khoá riêng. Thêm loại cảnh báo mới thì chép và đẩy lại hai tệp **trước khi** kéo `main` về máy thu:
khoá lạ làm workflow thoát 1, không mở issue, trong khi bộ đẩy ở máy thu đã ghi là đã gửi.

## Đọc log

- `canh-bao-boc: lượt xong mã N` — mỗi lượt đúng một dòng, kể cả lượt không có việc; khoảng cách giữa hai dòng liền nhau là
  nhịp thật của launchd (300 giây). Dòng này thưa đi hoặc dừng hẳn nghĩa là job không còn chạy.
- `gửi: mo s03` — đã gửi gói mở; issue do workflow tạo.
- `WARN canh-bao: nguồn «…» vắng` — tệp nguồn không có, bỏ điều kiện dựa trên nó, không đóng issue đang mở.
- `canh-bao-boc: token vắng | quyền … khác 600 | chủ … | đọc tệp token lỗi …` — thoát 5; sửa tệp token theo mục Token.
- `WARN canh-bao: không ghi được trạng thái — chưa gọi người cho s03` — S03 mất phiên, issue đang mở, nhưng tệp trạng thái không ghi được. Máy
  không nhắc tên ai để điện thoại khỏi rung mỗi 5 phút, nên lúc này có thể chưa ai biết. Sửa chỗ ghi ngay (đĩa đầy, quyền); lượt sau máy gọi.
- `canh-bao: LỖI GỬI` — thoát 4; xem token còn hạn, kho còn riêng tư, token chọn đúng kho nhận.
- `canh-bao: kho điều phối bị cấm` — thoát 4; ai đó trỏ `--kho` về kho điều phối, bỏ cờ ấy.
- `canh-bao: đổi kho … → … — gửi lại mọi điều kiện đang đỏ` — lượt đầu sau khi đích gửi đổi: bộ đẩy bỏ phần điều kiện của tệp
  trạng thái cũ và mở lại issue ở kho mới cho mọi điều kiện còn đỏ. Dòng lặp lại mỗi lượt tới khi một lượt gửi được.
- `kiem-quyen: LỆCH — …` / `kiem-thu-hoi: …` — thoát 6; xem mục Token.

## Đổi kho (VH17)

VH1b ban đầu gửi tới kho điều phối `phanlemanh/onehub-coord`; token khi ấy có quyền ghi nội dung kho điều phối. VH17 chuyển đích
sang kho nhận. Thứ tự đầy đủ, số đo và cách lùi: `_acceptance/canh-bao-day-kho-rieng-nhan/ho-so-ap.md`. Tóm tắt:

1. Mạnh tạo kho nhận riêng tư; người vận hành đẩy workflow lên đó (`xuat-workflow`).
2. Mạnh tạo token mới chỉ trên kho nhận (mục Token), giữ sẵn.
3. GS gộp và kéo `main` khi Mạnh sẵn sàng; Mạnh giữ tệp token cũ ở `~/.config/onehub/canh-bao-day.token.cu` (0600) rồi thay tệp
   token bằng token mới ngay sau đó. Giữa hai việc, lượt gửi lỗi thoát 4; cảnh báo trễ chứ không mất.
4. `--kiem-quyen` ĐẠT; diễn tập sự cố thật qua kho nhận.
5. Mạnh thu hồi token cũ; `--kiem-thu-hoi` trên tệp cũ trả 401; Mạnh xoá tệp cũ.
6. Người vận hành xoá `.github/workflows/canh-bao.yml` và `.github/canh-bao/xu-ly.mjs` khỏi `phanlemanh/onehub-coord`, đóng tay issue
   `canh-bao` còn mở ở đó sau khi issue mới đã có ở kho nhận.

## Cảnh báo tới điện thoại

HT111. S03 mất phiên thì chỉ người quét mã đăng nhập lại mới xử được, nên cảnh báo ấy gọi người nhận qua app GitHub trên điện thoại: gán vào
issue lúc mở, nhắc tên ở mỗi lượt nhắc 6 giờ. S03 đang đứt vì lý do khác mà chuyển sang mất phiên thì gọi ngay ở lượt đó. Loại cảnh báo khác
không gọi ai. Bảng loại cần người: `scripts/lib/canh-bao/can-nguoi.mjs`.

**Thấy thông báo thì thả 👍** ở issue, hoặc ở bình luận vừa nhắc tên. Đó là dấu duy nhất được tính là «người đã biết». Thả 👍 không làm ngừng
nhắc: lượt nhắc chạy tới khi S03 hồi.

**Phiên máy không bao giờ thả 👍 ở kho cảnh báo**, kể cả khi được nhờ xem hay đóng issue. Phiên máy dùng chung tài khoản GitHub với người nhận,
nên một 👍 của máy là một số đo giả.

### Năm chỗ phải kiểm trên điện thoại

Sai một chỗ là điện thoại im, và máy không biết điều đó.

1. App GitHub đã đăng nhập đúng tài khoản người nhận.
2. Hệ điều hành cho app GitHub gửi thông báo.
3. Trong app GitHub, phần cài đặt thông báo: bật «Direct mentions» và «Assignments».
4. Cũng trong app: tắt «Working Hours», hoặc đặt trọn ngày. Ngoài giờ ấy app không báo.
5. Chế độ ngủ hay không làm phiền của điện thoại: cho phép app GitHub, nếu muốn được gọi ban đêm.

### Đổi người nhận

Người nhận là biến `NGUOI_NHAN` của kho `phanlemanh/onehub-canh-bao` (Settings → Secrets and variables → Actions → Variables). Chưa đặt thì là chủ
kho. Người mới phải có quyền ở kho ấy, không thì GitHub không cho gán. Mỗi lần đổi người nhận hay đổi điện thoại, chạy lại lượt thử dưới đây.

### Thử điện thoại

Khoá điện thoại, gửi `mo`, chờ rung rồi thả 👍 ở issue. Ít nhất 10 phút sau, điện thoại lại khoá, gửi `nhac`, chờ rung rồi thả 👍 ở bình luận.
Xong thì gửi `dong` (không rung). Đừng đóng tay issue thử giữa hai lượt: khi ấy `nhac` mở issue mới và gán, nên chưa thử được đường nhắc tên.

```bash
CANH_BAO_TOKEN_TEP=~/.config/onehub/canh-bao-day.token node scripts/canh-bao-day/cai-boc.mjs --thu-dien-thoai mo
```

```bash
CANH_BAO_TOKEN_TEP=~/.config/onehub/canh-bao-day.token node scripts/canh-bao-day/cai-boc.mjs --thu-dien-thoai nhac
```

```bash
CANH_BAO_TOKEN_TEP=~/.config/onehub/canh-bao-day.token node scripts/canh-bao-day/cai-boc.mjs --thu-dien-thoai dong
```

Issue thử tên «Thử điện thoại, không có sự cố», khoá riêng `thu-dien-thoai`: không lẫn vào issue S03 và không đụng tệp trạng thái của bộ đẩy.

### Đo tới lúc người biết

```bash
node scripts/canh-bao-day/do-nguoi-biet.mjs --tu 2026-12-28
```

Lệnh chỉ đọc, dùng `gh` đang đăng nhập. Thêm `--den <ngày>` để chặn cuối, `--thu-dien-thoai` để đo issue thử. Mỗi lần S03 mất phiên một dòng:

- `người biết <giờ> · N phút` — có 👍 của người nhận. Chỉ kiểu này vào trung vị.
- `không có 👍 trước lúc hồi, chậm nhất <giờ> · tối đa N phút` — S03 đã hồi mà chưa ai thả 👍. N là chặn trên, không phải số đo. 👍 thả sau
  lúc hồi không đổi dòng này.
- `chưa ai biết, đã N phút` — còn đứt, chưa ai thả 👍.

Số phút luôn tính từ lúc S03 đứt, kể cả khi lúc đầu đứt vì lý do khác và máy chỉ gọi khi thấy mất phiên. Issue bị đóng tay lúc còn đứt thì máy mở
issue mới ở lượt nhắc sau, và lệnh ghép cả hai vào một dòng; không có issue mới thì ghi `đóng tay, không rõ lúc hồi`. Issue mở trước HT111 không có dòng `Đỏ từ` nên ghi `tính từ lúc máy báo`.
Không đọc được GitHub thì lệnh thoát 2 và không in bảng.

### Gọi hỏng

Cảnh báo vẫn vào kho, nhưng lượt workflow đỏ với dòng `không gọi được người nhận: …`. Lượt đỏ chỉ thấy ở trang Actions của kho cảnh báo; không có
gì báo cho ai.

| Chữ trong dòng lỗi | Việc cần làm |
|---|---|
| `tên trống`, `tên sai khuôn` | sửa biến `NGUOI_NHAN` |
| `không gán được trong kho`, `gán xong mà tên không có trong danh sách` | mời người ấy vào kho, hoặc đổi biến |
| `lời gọi gh lỗi` | máy đã thử ba lần. Lượt nhắc kế, tới 6 giờ sau, mới gọi lại: xem S03 ngay |

## Tiền model

HT87. Bộ đẩy đọc sổ `ai_spend` ở DB máy thu, trần ở `agent/config/tran-chung.json` (20 USD một ngày, 500 USD một tháng, giờ Việt Nam).

| Khoá | Khi nào mở | Việc cần làm |
|---|---|---|
| `tran-tien-80-ngay`, `tran-tien-80-thang` | tổng từ 80% trần của kỳ | mở `/ops/ai-calls` xem việc nào tiêu nhiều; chưa việc nào dừng vì cảnh báo này |
| `tran-tien-dung-ngay`, `tran-tien-dung-thang` | có lời gọi bị từ chối vì trần | dòng «Nhóm đã dừng» nêu nhóm: đọc lần hai dừng trước, rồi việc khác, cuối cùng đọc lần một. Bài chưa đọc được đọc bù khi sang kỳ mới; không cần làm gì trừ khi muốn đổi trần, việc ấy cần lời của Mạnh |

Issue tự đóng sau hai lượt bộ đẩy của ngày hay tháng mới. Đã có issue «chạm trần» thì không mở thêm issue 80% của cùng kỳ. Không đọc
được `ai_spend` thì có dòng `WARN … «ai_spend»` và issue đang mở giữ nguyên.

## Job hỏng

Từ VH5, mỗi lượt bộ đẩy đọc kết cục của các job nền do launchd khởi (`launchctl list`, `launchctl print`, chỉ đọc) và mở issue
`[canh-bao] Job nền thất bại — <tên>` khi một job đỏ đủ ngưỡng. Lượt gõ tay không được launchd đếm, nên không mở mà cũng không
đóng issue. Bảng job nằm ở `scripts/lib/canh-bao/job.mjs`; ba job mang tên nguồn thật chỉ có băm của nhãn trong mã.

| Tên trong issue | Job | Ngưỡng | Việc cần làm |
|---|---|---|---|
| `cloud-sync` | đồng bộ cloud mỗi 28′ | 2 lượt liền, một lượt deadlock, hoặc thước «Đồng bộ cloud» đỏ | đọc `pipeline/logs/cloud-sync.log` ở lượt đỏ; bước `sync-cloud` hỏng thì xem mục cloud-sync của `docs/ops/runtime-map.md`. `SYNC FAIL [shrink]`: đọc dòng `CHẶN XOÁ`, tìm vì sao máy thu mất dòng, rồi mới dùng lệnh `mo-chan` in sẵn. Tăng dần hỏng hai lần trong 24 giờ: `node scripts/cloud-sync-kieu.mjs tat`, trừ khi các lượt hỏng đó đều là chặn xoá (`tat` không gỡ chặn). Hai lượt bị chặn trở lên lúc tăng dần đang bật thì issue này còn mở tới 24 giờ sau lượt bị chặn cuối, dù đồng bộ đã xong |
| `cloud-sync-chan-xoa` | đồng bộ cloud dừng vì một bảng mất quá nửa số khoá ở máy thu (HT85) | một lượt | cloud đứng ở bản trước tại MỌI bảng. Issue mở khoảng 5 phút sau khi cả job `cloud-sync` kết thúc, không phải sau dòng `SYNC FAIL`. Tìm vì sao máy thu mất dòng: mất do lỗi thì sửa máy thu, lượt kế tự hết chặn; mất đúng ý thì chạy lệnh «Lệnh mở» trong issue, điền lý do. Issue chỉ đóng sau một lượt đồng bộ xong |
| `s03-nap-15phut` | nạp nhanh S03 mỗi 15′ | 2 lượt liền, hoặc một lượt deadlock | đọc `pipeline/logs/s03-nap-15phut.log`; deadlock thì xem hàng VH7 |
| `s03-nap-dem` | job nạp đêm của S03 | 1, hoặc một lượt deadlock | đọc nhật ký của job nạp đêm S03; dòng `401`, `402`, `het-tien`, `khoa` hay `thieu-khoa` thì xem ví và khoá model |
| `thu-duoi-s06` | thu đuôi S06 | 6 lượt liền | báo làn ZT |
| `ops-apply` | áp lệnh Ops kéo từ cloud | 6 lượt liền | `docs/ops/runtime-map.md`, mục ops-apply |
| `s06-ngay` | job ngày của S06 | 1 | báo làn ZT |
| `s02-ngay` | job ngày của S02 | 1 | báo phiên `s02` |
| `smoke` | phép thử khói hằng ngày | 1 | đọc nhật ký smoke |
| `collector` | bộ thu chung | 1 | báo ZV |
| `s08-danh-muc` | thu S08 | 1 | báo ZK |
| `s09-danh-ba` | thu S09 | 1 | báo ZK; lượt gõ tay xanh không đóng issue |
| `s10-bang-hang` | thu S10 | 1 | báo ZK |
| `thu-so-s06` | thu số S06 | 1, trừ mã 2 (dừng theo luật: captcha, bị chặn) | báo ZT |
| `do-chi-tieu-thu` | đo chỉ tiêu thu | 1 | báo LL |
| `sao-luu-ssd` | sao lưu ra SSD | 1 | đọc nhật ký lỗi `<nhãn>.err.log` của job trong `~/Library/Logs/onehub/` trên máy thu (ổ SSD chưa cắm, hết chỗ, khoá); script ở `~/onehub-backups/bin/`, ngoài kho này; báo phiên giám sát |
| `sao-luu-ssd-kiem` | kiểm bản sao lưu | 1 | như dòng `sao-luu-ssd` |
| `sao-luu-ssd-kiem-db` | kiểm bản dump DB | 1 | như dòng `sao-luu-ssd` |
| `colima-tu-len` | tự gỡ và bật lại DB sau khi đăng nhập (HT73), một lượt mỗi phiên | 1 | việc tự gỡ đã thôi, DB có thể còn chết: đọc `pipeline/logs/colima-tu-len.log` rồi làm mục «DB không lên sau khi máy khởi động lại» của `docs/ops/runtime-map.md`; bước khởi động lại colima ở đó cần lời của Mạnh. DB đã lên rồi thì xem «Đóng issue» bên dưới |
| `so-luot-chay` | nạp sổ lượt chạy mỗi 15′ (BT5) | 2 lượt liền | đọc `pipeline/logs/so-luot-chay.log`: mã 1 là lỗi khác, thường là DB không nối được; mã 2 là thiếu nhật ký nguồn hoặc chưa áp migration 178; mã 3 là có dòng nhật ký không đọc được hay bước lạ. Mã 20, 21 chỉ là hàng việc bóng (BT7) hỏng hay quá 20 giây: sổ đã nạp xong, không mất gì; tắt bóng bằng cách xoá tệp `~/.config/onehub/hang-viec-bong.on`, lượt sau hết đỏ. Báo phiên giám sát |
| `doc-gop-hang-ngay` | bước đọc gộp của job nạp đêm S03 | hỏng từ hai lần, lần đầu và lần gần nhất cách nhau từ 20 giờ | lỗi model (gateway quá tải, quá giờ): xem model đang cấu hình và trạng thái nhà cung cấp |
| `mau-soat-cuon-chieu` | bước mẫu soát của cloud-sync | như trên | như trên |
| `enrich-run` | bước làm giàu của job nạp đêm S03 | như trên | như trên |

Chưa bật, có lý do trong mã: job nạp S05 (đỏ vì chờ khoá nạp chung), hai job canh kênh S03 (đã có điều kiện riêng),
`collector-api` (thường trực, không có lượt), `canh-bao-day` (chính bộ đẩy).

Đóng issue: issue đóng sau hai lượt bộ đẩy liền nhau không còn đỏ, tức sau khi một lượt do launchd khởi thoát 0. Muốn đóng sớm thì
chờ lịch kế tiếp, hoặc chạy `launchctl kickstart gui/$(id -u)/com.oneinvest.<nhãn>` — việc của làn sở hữu job, không phải của bộ đẩy.
Lượt chạy tay ngoài launchd không đóng issue. Khởi động lại máy hay đăng nhập lại làm số lượt về 0: chuỗi đỏ giữ nguyên tới lượt đầu tiên
của phiên mới. Bộ đẩy nhận ra phiên mới khi số lượt của chính nó không tăng, nên lượt đầu ấy được tính, và chỉ tính một lần, cả khi số
lượt trùng số cũ (HT82).

Riêng `colima-tu-len` không có lịch kế tiếp: issue còn mở tới lần đăng nhập sau dù DB đã lên. Khi chắc DB đã lên
(`nc -z 127.0.0.1 5433` thoát 0) thì chạy `launchctl kickstart gui/$(id -u)/com.oneinvest.colima-tu-len`: lúc DB đang chạy, tác vụ chỉ nhìn khoảng
một phút rồi thoát 0, không đụng máy ảo; issue đóng sau hai lượt bộ đẩy. DB chưa lên thì đừng chạy lệnh này, làm theo `runtime-map.md`.

DB chết thật có thể kéo theo nhiều issue cùng lúc: «Postgres máy thu không nghe», `colima-tu-len`, và các job cần DB. Gỡ DB trước, phần còn lại tự đóng.

Dòng `WARN canh-bao: JOB FAIL mới của job «…» — job chưa bật cảnh báo (chờ VH5), chỉ ghi nhật ký` là của đường JOB FAIL cũ, vẫn còn in
cả với job đã có ở bảng trên. Bỏ qua chữ «chưa bật»: job có mở issue hay không chỉ theo bảng trên.

Dòng nhật ký mới:

- `WARN canh-bao: launchctl list không đo được — bỏ qua mọi job lượt này` — launchctl lỗi hay quá giờ; issue job đang mở giữ nguyên.
- `WARN canh-bao: job «<tên>» không đo được — …` — một nhãn vắng hay đầu ra lạ khuôn; issue của job đó giữ nguyên.
- `WARN canh-bao: nhãn launchd «<nhãn>» không ở bảng bật hay chưa bật — chưa theo dõi` — job mới chưa được xếp bảng; thêm vào
  `job.mjs`, bảng viết tay ở `scripts/canh-bao-job.test.mjs` và bảng ở mục này. Job có plist hay bộ cài trong kho thì test
  `scripts/canh-bao-bang-job.test.mjs` đỏ trước khi gộp; job cài mà kho không nêu nhãn thì chỉ có dòng này báo.
- `WARN canh-bao: không đọc được số lượt của bộ đẩy — bỏ qua mọi job lượt này, lượt sau xét lại` — `launchctl print` của chính bộ đẩy lỗi
  hoặc nhãn của nó vắng, nên không biết launchd đã đếm lại từ 0 chưa; issue đang mở giữ nguyên. Còn in quá 15 phút thì báo phiên giám sát:
  trong lúc ấy không job nào được theo dõi.
- `canh-bao: <tên> mã <n> — trạng thái đã biết, không tính` — mã không tính của job (bảng trên).
- `WARN canh-bao: bước model «<bước>» hỏng lần liền <k> từ <giờ>` — lượt chỉ hỏng vì model, không tính lượt đỏ của job.
  Hết tiền, khoá bị từ chối hay thiếu khoá không thuộc dòng này: lượt ấy là lượt đỏ thật của job.
- `WARN canh-bao: thước Đồng bộ cloud không đo được — …` / `… trả đầu ra lạ — giữ issue` — lệnh thước không cho kết luận.

## Bật lại một lịch đã bỏ

Lịch gỡ khỏi máy thu thì bỏ luôn khỏi bảng job, không thì mỗi lượt nhật ký in một dòng «không đo được» sai. Lịch chạy lại mà bảng chưa có
dòng thì mỗi lượt có dòng `… không ở bảng bật hay chưa bật — chưa theo dõi`. Dòng ấy chỉ nằm trong nhật ký, không mở issue, nên ai bật
lại lịch phải thêm dòng ngay trong cùng việc.

Đã bỏ: `s16-thuoc-tinh` (thu S16, gỡ khỏi máy thu 24/12, HT93). Khi thu S16 trở lại:

1. Chép nguyên dòng này vào `BANG_JOB` của `scripts/lib/canh-bao/job.mjs`, ngay trước dòng `thu-so-s06`. Mã 40 là mất phiên đăng nhập, đã có
   cảnh báo đăng nhập riêng nên không tính là hỏng.

   ```js
   { nhan: "s16-thuoc-tinh", ten: "s16-thuoc-tinh", nguong: 1, boQua: [40] },
   ```

2. Thêm lại dòng S16 ở bảng viết tay `BANG_VIET_TAY` và bỏ S16 khỏi `DA_GO` trong `scripts/canh-bao-job.test.mjs`; xoá
   `scripts/canh-bao-bo-lich-s16.test.mjs`; thêm lại dòng S16 ở bảng của mục «Job hỏng» và bỏ đoạn «Đã bỏ» này.
3. Gộp vào `main`, kéo checkout chính về bản ấy.
4. Rồi mới nạp lịch, trước giờ chạy đầu tiên ít nhất 10 phút và không chạy tay ngay. Tệp trạng thái còn giữ số lượt cũ của lịch đã bỏ; bộ đẩy
   phải thấy lịch lúc chưa chạy lượt nào thì số ấy mới về 0, không thì lượt hỏng đầu tiên bị coi là lượt cũ và không báo. Kiểm trước giờ
   chạy đầu, lệnh phải in `0`; in số khác thì chờ thêm 5 phút rồi xem lại:

   ```bash
   node -p 'JSON.parse(fs.readFileSync("state/canh-bao-day.json","utf8")).job.job["s16-thuoc-tinh"].xong'
   ```

   Lịch lỡ nạp hay lỡ chạy trước khi dòng vào `main` thì gỡ ra, nạp lại rồi kiểm như trên.
5. Xem `pipeline/logs/canh-bao-day.log`: hết dòng «chưa theo dõi» của lịch ấy là đã theo dõi lại.
