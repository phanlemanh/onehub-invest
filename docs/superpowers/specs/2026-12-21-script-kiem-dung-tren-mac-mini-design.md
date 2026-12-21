# HT7 script kiểm đúng trên Mac mini — thiết kế

Hồ sơ `_acceptance/script-kiem-dung-tren-mac-mini/`. Gốc: audit 24/11 §11; PR 528 (đã đóng, chưa gộp).

## 1. Hiện trạng đo 21/12 trên Mac mini

| Vế của hàng | Đo | Kết luận |
|---|---|---|
| `check-freshness` không đỏ giả vì đường dẫn máy cũ | Không còn đường dẫn cứng nào trong `scripts/check-freshness.mjs`, `scripts/lib/freshness.mjs`, `scripts/lib/canh-bao/`. DB không nghe thì thoát 1, in `không chạy được — ECONNREFUSED` và từng lỗi con | **Đã đạt** từ 02/12 (commit `048644679`, ca `HT48-AC-10`). Cắt khỏi hàng |
| `check-db-autostart static`, `diff` | ĐẠT | Đã đạt, chỉ giữ không gãy |
| `check-db-autostart live` | KHÔNG ĐẠT: tìm nhãn `homebrew.mxcl.colima`, máy này dùng `sh.brew.colima` | Đỏ vì lý do sai |
| `check-db-autostart live-selftest` | Dừng: không có tệp plist của nhãn cũ để chép | Hỏng |

**Chỉ sửa nhãn thì ra xanh sai.** Chạy bản của PR 528 trên máy này: bốn dòng PASS, thoát 0. Nhưng lần tự khởi động gần nhất đã hỏng:

- 17/12 10:51 máy khởi động lại. 12:34:22 `sh.brew.colima` chạy, `colima start -f` thoát lỗi ngay (`error starting vm`), mã thoát 1.
- LaunchAgent khai `KeepAlive: SuccessfulExit = true`, nên lỗi thì launchd không thử lại (`runs = 1`).
- 12:58:39 tiến trình máy ảo hiện tại mới bắt đầu, ngoài tác vụ của launchd. DB lên lại nhờ việc khác, không nhờ chuỗi tự khởi động.
- `launchctl list sh.brew.colima` hôm nay: không có `PID`, `LastExitStatus = 256` (mã thoát 1).

Nhật ký colima có 15 lần khởi động, một lần lỗi như trên. Nguyên nhân của lần lỗi chưa xác định, và không thuộc hàng này.

## 2. Lựa chọn

`live` xanh khi và chỉ khi mọi điều sau đúng:

1. Container `one-invest-db` đang chạy, policy `unless-stopped` hoặc `always` (như cũ).
2. Tìm thấy LaunchAgent colima ở một trong hai nhãn Homebrew đã dùng: `sh.brew.colima`, `homebrew.mxcl.colima`. Có cả hai tệp thì chọn nhãn
   đang nạp. Không có tệp nào thì đỏ, nêu cả hai nhãn.
3. `RunAtLoad = true`, và nhãn ấy đang nạp (như cũ).
4. **Mới:** tác vụ đang có `PID`. `colima start -f` chạy ở tiền cảnh, nên lần tự khởi động thành công luôn để lại một tiến trình sống. Không có `PID`
   nghĩa là colima đang chạy (nếu chạy) không phải nhờ launchd. Dòng đỏ nêu mã thoát của lần chạy cuối.

Đọc bằng `launchctl list <nhãn>`, đã dùng sẵn trong script. Không đọc `launchctl print`: trang hướng dẫn của lệnh ghi đầu ra của nó không phải
giao diện ổn định. `LastExitStatus` là mã chờ kiểu wait(2): 256 là thoát 1, số nhỏ hơn 256 là chết vì tín hiệu.

**Lối đã loại**

- Chỉ sửa nhãn (PR 528): xanh sai trên chính máy thu, đã chạy thử.
- In cảnh báo mà vẫn thoát 0: trái điều kiện bật của hàng, «đỏ khi không».
- Đỏ khi `LastExitStatus` khác 0, không nhìn `PID`: tác vụ lỗi một lần rồi tự chạy lại được vẫn đỏ, dù DB tự lên được.

**Hệ quả phải biết:** gộp xong, `live` trên Mac mini **vẫn đỏ**, nhưng đỏ đúng chỗ. Nó xanh khi colima được khởi động lại qua launchd. Việc đó làm
DB gián đoạn và là khởi động lại dịch vụ nền, cần lời riêng của Mạnh; không thuộc hàng này.

## 3. Bảng phủ ca

Số ở cột «gặp thật» lấy từ Mac mini, M5 và nhật ký colima ngày 21/12.

| Nhãn có tệp plist | Nạp | Tác vụ | `live` | Gặp thật | Tiêu chí |
|---|---|---|---|---|---|
| `sh.brew.colima` | có | có PID | xanh | Mac mini sau 09/12 | AC-1 |
| `homebrew.mxcl.colima` | có | có PID | xanh | máy cũ, 23/10 | AC-1 |
| cả hai | một trong hai | có PID | xanh, theo nhãn đang nạp | chưa gặp | AC-1 |
| không nhãn nào | — | — | đỏ, nêu hai nhãn | chưa gặp | AC-2 |
| một nhãn | không | — | đỏ | chưa gặp | AC-2 |
| một nhãn, `RunAtLoad` false | có | có PID | đỏ | chưa gặp | AC-2 |
| một nhãn | có | không PID, thoát 1 | đỏ, nêu mã 1 | Mac mini 17/12 tới nay | AC-3 |
| một nhãn | có | không PID, chết vì tín hiệu | đỏ, nêu tín hiệu | M5 hôm nay (−15) | AC-3 |
| một nhãn | có | không PID, thoát 0 | đỏ, nêu mã 0 | chưa gặp | AC-3 |
| một nhãn | có | có PID, lần trước lỗi | xanh | chưa gặp | AC-3 |

Ai đọc đầu ra này: người chạy tay theo `docs/ops/runtime-map.md`, và phép đo của hai hồ sơ đã ký `db-tu-khoi-dong` (E5, E9), `db-vao-volume` (E14).
Không tác vụ định kỳ nào gọi nó.

## 4. Tệp đổi

- `scripts/check-db-autostart.sh`: chọn nhãn, thêm kiểm `PID`, `live-selftest` dùng nhãn tìm được và thêm bản hỏng cho hai điều mới.
- `scripts/check-db-autostart.test.mjs` (mới): chạy script thật với `HOME`, `launchctl`, `docker` giả; không cần DB, không chạm Docker. `plutil`
  chỉ có trên macOS nên trên CI Linux tệp bỏ qua có tên.
- `docs/ops/runtime-map.md`, mục «DB local tự khởi động»: hai nhãn, cách đọc dòng đỏ mới, sự cố 17/12.

`check-freshness.mjs` và test của nó nằm trong vùng cũ của hàng nhưng không cần sửa. `docs/ops/runtime-map.md` là tệp thêm.
