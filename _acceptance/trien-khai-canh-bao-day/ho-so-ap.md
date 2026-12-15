# Hồ sơ áp lên máy thu — trien-khai-canh-bao-day (VH1b)

**Khi nào và ai làm.** Áp SAU khi PR gộp, từ checkout chính `~/dev/onehub-invest` ở `main` (đã `pull --ff-only`). Plist launchd
mới cần lời riêng của Mạnh; chữ ký Cổng Bằng chứng không thay lời ấy. ZV (làn vận hành) thực thi qua tin GIAO của LL. Diễn tập
mở issue THẬT ở kho riêng tư, nên chỉ chạy sau chữ ký. Không có bước DB hay cloud.

**Điều kiện trước.** Mạnh đã tạo và cất token theo `docs/ops/canh-bao-day.md` mục Token, ở `~/.config/onehub/canh-bao-day.token`,
quyền 0600. ZV không đọc, không in, không tạo token. Lệnh dưới chỉ trỏ ĐƯỜNG tệp qua `CANH_BAO_TOKEN_TEP`.

## 1. Trạng thái trước (ghi lại trước khi áp)

```bash
ls ~/Library/LaunchAgents | grep '^com\.oneinvest\.' ; launchctl list | grep com.oneinvest
```

Mong đợi: chưa có `com.oneinvest.canh-bao-day`.

```bash
gh issue list -R phanlemanh/onehub-coord --label canh-bao --state all --limit 50
```

Ghi số issue `canh-bao` đang mở và đã đóng (mong đợi: 0, nhãn chưa có). Ghi thêm danh sách `.github/` của bản sao onehub-coord
(mong đợi: chưa có `workflows/canh-bao.yml`, `canh-bao/xu-ly.mjs`).

## 2. Số chạy thử

- Giả lập, đo trong lượt chấm bằng ca `VH1b-AC-6` (`scripts/canh-bao-day/cai.test.mjs`, gốc kho tạm chép bộ đẩy VH1 thật, đồng
  hồ giả): `StartInterval=300 phut=34`. Lượt xanh gửi 0 gói; cấy chuỗi DOWN `s03` thì mở đúng 1 issue sau 34′; hai lượt hồi
  thì đóng; `go` sạch plist và trạng thái. Chiều đỏ: plist 3600 thì quá biên 35′.
- Trên máy thu, trước khi cài:

  ```bash
  node scripts/canh-bao-day/cai.mjs ve
  ```

  Mong đợi: plist nhãn `com.oneinvest.canh-bao-day`, `StartInterval` 300, `RunAtLoad`, `ProgramArguments` = node tuyệt đối +
  `scripts/canh-bao-day/cai-boc.mjs`, `CANH_BAO_TOKEN_TEP` là đường tệp (không có giá trị token).

  ```bash
  CANH_BAO_TOKEN_TEP=~/.config/onehub/canh-bao-day.token node scripts/canh-bao-day/cai-boc.mjs --thu
  ```

  Lượt khô: không gọi `gh`, không ghi trạng thái. Mong đợi thoát 0, các dòng `thu: …` nếu có điều kiện đang đỏ thật. Thoát 5 →
  sửa tệp token theo runbook trước khi đi tiếp.

## 3. Lệnh áp

1. Workflow kho riêng tư:

   ```bash
   node scripts/canh-bao-day/cai.mjs xuat-workflow --dich <bản sao onehub-coord>
   ```

   Rồi commit và đẩy hai tệp `.github/workflows/canh-bao.yml`, `.github/canh-bao/xu-ly.mjs` lên `phanlemanh/onehub-coord`.
2. Lịch 5′:

   ```bash
   node scripts/canh-bao-day/cai.mjs cai
   ```

   Mong đợi: `đã cài com.oneinvest.canh-bao-day: mỗi 5′ (RunAtLoad), log …/pipeline/logs/canh-bao-day.log`. Từ chối (thoát 2)
   khi gốc không phải checkout chính ở `main` hoặc token vắng/quyền sai: dừng và báo, không sửa tay.

## 4. Cách lùi

```bash
node scripts/canh-bao-day/cai.mjs go
```

`launchctl bootout`, xoá plist và `state/canh-bao-day.json`; giữ log và tệp token. Rồi xoá hai tệp workflow ở onehub-coord
(commit, đẩy). Gỡ hẳn thì Mạnh thu hồi token trên GitHub; `go --xoa-token` xoá thêm tệp token. Issue `canh-bao` đã mở giữ
nguyên làm lịch sử.

## 5. Lệnh kiểm sau — diễn tập bốn bước

Chạy trong 07–22h giờ VN (ngưỡng ngày của `s03` là 30′ DOWN; đêm là 60′). Thư mục tạm `T` cho log cấy và trạng thái diễn tập.

1. **Lượt đầu xanh, nhịp thật của launchd.** Sau `cai`, đợi lượt RunAtLoad và thêm hai nhịp (khoảng 11′):

   ```bash
   node scripts/canh-bao-day/cai.mjs kiem
   ```

   ```bash
   grep 'canh-bao-boc: lượt xong' pipeline/logs/canh-bao-day.log | tail -3
   ```

   ```bash
   plutil -extract StartInterval raw ~/Library/LaunchAgents/com.oneinvest.canh-bao-day.plist
   ```

   Mong đợi: `kiem` báo `đã nạp`; mỗi lượt có đúng một dòng `canh-bao-boc: lượt xong mã 0`, kể cả lượt không có việc (lượt
   đầu ghi log); khoảng cách giữa các dòng liền nhau bằng `StartInterval` (300 giây) ±1′, đo trên dòng do chính launchd gọi;
   `gh issue list -R phanlemanh/onehub-coord --label canh-bao --state open` không thêm issue nào khi mọi điều kiện thật xanh
   (lượt đầu gửi 0 gói). Ghi `StartInterval` đọc được và các giờ của ba dòng.
2. **Tạm dừng job thật, cấy `s03`, chạy theo đúng nhịp của plist.** Job thật cùng đọc issue mở theo khoá; thấy `s03` mở trong
   khi điều kiện thật xanh thì nó sẽ đóng issue diễn tập sau hai lượt. Nên tạm dừng nó trong bước 2–3:

   ```bash
   launchctl bootout gui/$(id -u) ~/Library/LaunchAgents/com.oneinvest.canh-bao-day.plist
   ```

   Giờ cấy = bây giờ. Ghi vào `T/home/.openclaw/logs/oneinvest-zalo-pipe.log` một dòng DOWN theo khuôn VH1 (khuôn dòng ở
   fixture `scripts/canh-bao-day.test.mjs`) mang giờ cấy: `<ISO UTC> heartbeat zalouser DOWN accs=0/1 reason=stopped`. Rồi lặp,
   tối đa 10 lượt: chạy bọc một lần; issue `canh-bao` khoá `s03` chưa mở thì thêm một dòng DOWN mang giờ hiện tại, ngủ đúng
   `StartInterval` vừa đọc ở bước 1, chạy lại. Không cấy dòng lùi giờ.

   ```bash
   CANH_BAO_TOKEN_TEP=~/.config/onehub/canh-bao-day.token node scripts/canh-bao-day/cai-boc.mjs --goc T/goc --home T/home --trang-thai T/trang-thai.json
   ```

   Mong đợi: các lượt đầu thoát 0, không gửi gì; lượt có chuỗi DOWN đủ 30′ in `gửi: mo s03`; đúng 1 issue `canh-bao` mới ở
   onehub-coord, thân mở đầu `canh-bao-khoa: s03`; giờ tạo issue − giờ cấy ≤ 35′ (ngưỡng ô cơ hội `bat_khi`). Số phút này phụ
   thuộc nhịp: nhịp 300 giây cho khoảng 30–35′ (giả lập: 34′); nhịp 3600 giây cho 60′ và vượt ngưỡng. Ghi số phút và số lượt.
3. **Hồi.** Thêm vào cùng tệp log một dòng `<ISO UTC bây giờ> heartbeat zalouser up accs=1/1`, rồi chạy lại lệnh bọc ở bước 2
   hai lần. Mong đợi: lượt hai gửi `dong s03`; issue diễn tập đóng.
4. **Gỡ sạch, cài lại.**

   ```bash
   node scripts/canh-bao-day/cai.mjs go
   ```

   Mong đợi: `launchctl list | grep com.oneinvest.canh-bao-day` rỗng, không còn plist, tệp token vẫn ở
   `~/.config/onehub/canh-bao-day.token`. Rồi `node scripts/canh-bao-day/cai.mjs cai` để job chạy tiếp, và
   `node scripts/canh-bao-day/cai.mjs kiem` báo `đã nạp`.

Báo XONG kèm số thật cạnh số chạy thử: `StartInterval` và khoảng cách các dòng log bước 1 (so 300 giây), số phút bước 2 (so 34′ giả lập, ngưỡng 35′), số lượt hồi tới khi đóng (so 2), số issue
mở trước và sau. Lệch thì dừng và báo, không tự sửa cho khớp.
