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

- 17/12 10:51 máy khởi động lại sau một lần sập. Máy bật FileVault nên chờ người đăng nhập tới 12:34, không phải lỗi colima.
- 12:34:22 tác vụ `sh.brew.colima` chạy và thoát lỗi ngay: `ha.sock: connect: connection refused`, `error starting vm`, mã thoát 1. Nguyên nhân: Lima 2.2.0
  đọc nhầm số tiến trình cũ sau khi máy sập; sửa ở hàng HT73.
- Plist khai `KeepAlive: SuccessfulExit = true`: thoát 0 thì launchd chạy lại, thoát lỗi thì thôi. `runs = 1`.
- 12:58:39 máy ảo hiện tại mới được bật, ngoài launchd.
- `launchctl list sh.brew.colima` hôm nay: không có `PID`, `LastExitStatus = 256` (mã thoát 1).

Trên Mac mini nhật ký có ba lần khởi động máy từ 04/12: hai lần colima lên (04/12, 09/12), một lần lỗi (17/12).

**Vòng lặp chạy lại, đã gặp thật.** 23/11 22:13 tới 24/11 05:05, máy ảo chạy ngoài launchd. Tác vụ thấy «already running», thoát 0, và launchd chạy lại
khoảng 10 giây một lần, 2.383 dòng trong hai ngày. Trong vòng lặp này PID hiện rồi mất, nên chỉ hỏi «có PID không» thì lúc xanh lúc đỏ.

## 2. Lựa chọn

**Lệnh chỉ đọc không đoán được tương lai.** Sáng 17/12, trước khi máy sập, mọi dấu đều lành mà lần khởi động sau vẫn hỏng. Vì vậy `live` chỉ hứa điều nó
đo được: launchd đang giữ colima, và các mắt xích cấu hình còn đủ. Xanh không bảo đảm lần khởi động sau; đỏ thì chuỗi tự khởi động hiện không
đứng vững.

`live` xanh khi và chỉ khi mọi điều sau đúng:

1. Container `one-invest-db` đang chạy, policy `unless-stopped` hoặc `always` (như cũ).
2. Có tệp plist của một trong hai nhãn Homebrew đã gặp: `sh.brew.colima`, `homebrew.mxcl.colima`. Có cả hai thì chọn nhãn có PID, rồi nhãn đang
   nạp. Không có tệp nào thì đỏ, nêu cả hai nhãn.
3. `RunAtLoad = true`, và nhãn ấy đang nạp (như cũ).
4. **Mới:** tác vụ có `PID`, và tiến trình ấy đã sống từ 60 giây trở lên (`ps -o etime=`). `colima start -f` chạy ở tiền cảnh nên khi launchd giữ
   colima thì luôn có một tiến trình sống lâu; vòng lặp ở trên không lượt nào sống tới 60 giây.

Dòng đỏ của điều 4 nói «launchd không giữ colima» kèm lần cuối thoát thế nào, hoặc «tác vụ mới chạy N giây, chờ một phút rồi chạy lại».

Đọc bằng `launchctl list <nhãn>`, đã dùng sẵn trong script. Giải mã `LastExitStatus`: `& 127` khác 0 là tín hiệu; 0 là «thoát 0 hoặc chưa chạy
lần nào»; còn lại chia 256. `launchctl print` chỉ dùng làm nguồn đối chiếu trong phép đo, vì trang hướng dẫn ghi đầu ra của nó không ổn định.

**Lối đã loại**

- Chỉ sửa nhãn (PR 528): xanh sai trên chính máy thu, đã chạy thử.
- In cảnh báo mà vẫn thoát 0: trái điều kiện bật của hàng, «đỏ khi không».
- Đỏ theo `LastExitStatus`: tác vụ lỗi một lần rồi tự chạy lại được vẫn đỏ.
- Đọc nhật ký colima để biết lần khởi động máy gần nhất: nhật ký không ghi lần nào là do máy khởi động, và cũng không đoán được lần sau.

**Giới hạn đã biết của `live`:** không kiểm việc chờ người đăng nhập (FileVault); không phát hiện nhãn bị tắt bằng `launchctl disable` mà tác vụ
vẫn đang sống.

**Hệ quả phải biết:** gộp xong, `live` trên Mac mini **vẫn đỏ**, nhưng đỏ đúng chỗ. Đưa nó về xanh phải dừng máy ảo trước, rồi mới cho launchd khởi
động tác vụ; làm ngược thứ tự thì sinh lại vòng lặp. Việc đó làm DB gián đoạn, cần lời riêng của Mạnh, và không thuộc hàng này.

## 3. Bảng phủ ca

Cột «gặp thật» lấy từ Mac mini, M5 và nhật ký colima tới ngày 21/12.

| Nhãn có tệp plist | Nạp | Tác vụ | `live` | Gặp thật | Tiêu chí |
|---|---|---|---|---|---|
| `sh.brew.colima` | có | PID sống lâu | xanh | Mac mini 09/12 tới 17/12 | AC-1 |
| `homebrew.mxcl.colima` | có | PID sống lâu | xanh | máy cũ, 23/10 | AC-1 |
| cả hai | một nhãn | PID sống lâu | xanh, theo nhãn đang nạp | chưa gặp | AC-1 |
| cả hai | cả hai | một nhãn có PID | xanh, theo nhãn có PID | chưa gặp | AC-1 |
| không nhãn nào | — | — | đỏ, nêu hai nhãn | chưa gặp | AC-2 |
| một hoặc cả hai | không | — | đỏ | chưa gặp | AC-2 |
| một nhãn, `RunAtLoad` false | có | PID sống lâu | đỏ | chưa gặp | AC-2 |
| một nhãn | có | không PID, thoát 1 | đỏ, nêu mã 1 | Mac mini 17/12 tới nay | AC-3 |
| một nhãn | có | không PID, chết vì tín hiệu | đỏ, nêu tín hiệu | M5 21/12 (15) | AC-3 |
| một nhãn | có | không PID, mã 0 | đỏ, nêu «thoát 0 hoặc chưa chạy» | Mac mini 23–24/11, giữa hai lượt của vòng lặp | AC-3 |
| một nhãn | có | PID mới sinh | đỏ, bảo chờ một phút | Mac mini 23–24/11, trong vòng lặp | AC-3 |
| một nhãn | có | PID sống lâu, lần trước lỗi | xanh | chưa gặp | AC-3 |

Ai đọc đầu ra này: người chạy tay theo `docs/ops/runtime-map.md`, và phép đo của hai hồ sơ đã ký (Notes của hợp đồng). Không tác vụ định kỳ nào
gọi nó.

## 4. Tệp đổi

- `scripts/check-db-autostart.sh`: chọn nhãn, thêm điều 4, `live-selftest` dùng nhãn tìm được và thêm bản hỏng cho điều 4.
- `scripts/check-db-autostart.test.mjs` (mới): chạy script thật với `HOME`, `launchctl`, `docker`, `ps`, `plutil` giả; không DB, không Docker, nên
  chạy được cả trên CI Linux. `plutil` thật do `live-selftest` trên Mac mini đo.
- `docs/ops/runtime-map.md`, mục «DB local tự khởi động»: hai nhãn, cách đọc dòng đỏ mới, sự cố 17/12, thứ tự đưa về xanh.

`check-freshness.mjs` và test của nó nằm trong vùng cũ của hàng nhưng không cần sửa. `docs/ops/runtime-map.md` là tệp thêm.
