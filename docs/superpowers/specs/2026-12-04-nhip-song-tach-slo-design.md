# Nhịp sống S03 tách khỏi SLO (VH2, T3)

## Vấn đề
SLO 72 giờ trả lời «dữ liệu có cũ không». 13/11 kênh S03 đứt 34,1 giờ mà `check-freshness` vẫn nói «tươi». Cần một thước riêng
trả lời «kênh còn chạy không», không đổi SLO.

## Số thật trên máy thu (đếm 04/12, chỉ đọc thư mục bản thu S03, 41.003 thư mục từ trước tới nay, 29.139 mốc trong 30 ngày, không gộp không lọc; 29.138 khoảng)
| Khung (giờ VN, theo lúc bản thu tới) | Số khoảng cách | Trung vị | p99 | Lớn nhất | ≥ 30′ | ≥ 3 giờ |
|---|---|---|---|---|---|---|
| ban ngày 07–22h | 23.509 | 60 giây | 120 giây | 34,1 giờ | 2 | 2 |
| đêm | 5.629 | 60 giây | 29′ | 4,4 giờ | 46 | 1 |

Phát lại từng phút 30 ngày theo luật dưới: đúng ba sự cố, 09/11 23,6 giờ · 13/11 34,1 giờ · 23/11 4,4 giờ; đỏ lúc tuổi 30–31 phút;
không lần đỏ nào khác. Lần 23/11 là hôm chuyển máy thu. Giữ nguyên ngưỡng 30′ cho cả đêm thì đêm có 46 khoảng vượt ngưỡng.

## Thiết kế
- `scripts/lib/nhip-song.mjs` (mới), hai phần:
  - `xetNhip({ now, moiNhat })` — thuần. Ban ngày (07:00–21:59 giờ VN): tuổi ≥ 1.800 giây là `dut`. Đêm: tuổi ≥ 10.800 giây là `dut`.
    **Giữ đỏ qua 22:00**: nếu lúc 22:00 gần nhất tuổi đã ≥ 1.800 giây thì đêm vẫn `dut` tới khi có bản thu mới. Không có luật này, kênh đứt
    lúc 20:00 sẽ đỏ 20:30, tự xanh 22:00–23:00 rồi đỏ lại. Không cần nhớ trạng thái: chỉ tính từ `now` và `moiNhat`. Lúc giữ đỏ, `thresholdSeconds` là 1.800 và `held` là true, nên `status` luôn suy được từ tuổi ≥ ngưỡng.
  - `docBanThuMoiNhat(thuMuc)` — mtime lớn nhất của thư mục `*__zalo-agent__*`, mọi tầng con, như lệnh find của L6(a) (scripts/zalo-watchdog.sh:316).
- Trạng thái: `song` · `dut` · `khong-do-duoc` (không có thư mục, không đọc được, hay chưa có bản thu nào). `khong-do-duoc` không bao giờ hiện như `song`.
- `check-freshness`: thêm một dòng. `song` ra stdout; `dut` ra stderr, thoát 1, vào tin WEBHOOK; `khong-do-duoc` chỉ in thông báo, không
  đổi mã thoát (worktree, CI không có thư mục bản thu). Hàng S03 72 giờ không đổi. Bảng sáu ô ở AC-4.
- `push-ops-facts`: khối `liveness` qua `measure()` (có `measured_at`), `{ items: [{ code: "S03", status, ageSeconds, thresholdSeconds, held, frame, last }] }`.
  `khong-do-duoc` thì ném, khối mang `error`.
- `app/src/lib/ops-facts.ts`: thêm tên `liveness` vào danh sách khối để bên đọc không bỏ rơi; không màn nào đổi.
- Mốc ở tương lai (mtime lệch) là `song`, tuổi 0, đúng như L6(a); chấp nhận có tên: một mtime lệch tới mai che kênh đứt tới mai, ở cả hai thước.
- Mã nguồn chỉ là `S03`, khuôn tên thư mục là khuôn làn thu đang dùng trong kho; không tên nguồn thật, không đường dẫn máy trong khối.

## Ai đọc đầu ra
Dòng check-freshness: skill ops-check, người vận hành, WEBHOOK nếu đặt. Khối facts: `readOpsFacts` ở app cloud; chưa màn nào vẽ (VH8 và D4 sau này).
Cảnh báo đẩy tới người là VH1, không phải hàng này.

## Chỗ lệch đã biết
VH1 đỏ theo heartbeat DOWN 60′ đêm; hàng này đỏ theo bản thu 3 giờ đêm. Hai tín hiệu khác nhau (GS phán 03/12: giữ).

## Triển khai
Không migration, không launchd, không chạm scripts/zalo-*. Gộp xong, lượt cloud-sync 15′ kế tiếp tự đẩy khối mới.
