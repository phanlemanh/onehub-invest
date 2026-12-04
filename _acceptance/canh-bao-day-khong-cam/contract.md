---
schema_version: 1
feature: Bộ đẩy cảnh báo không còn tự câm khi chính nó hỏng — thiếu thư mục trạng thái thì tự tạo, lỗi khoá lượt thì nói ra, hai lượt chạy sát nhau không cùng gửi
slug: canh-bao-day-khong-cam
owner: phanlemanh@gmail.com
risk_tier: T2
surfaces: [cli]
status: signed-off
approved_by: Mạnh
approved_at: 2026-12-01
design_doc: _acceptance/canh-bao-day-khong-cam/design.md
---

# Acceptance Contract: canh-bao-day-khong-cam

## Context

Hàng VH1c (dãy P3), sau VH1 `canh-bao-day-toi-nguoi`. Ở Cổng Bằng chứng VH1 (01/12) Mạnh chọn «mở hợp đồng mới» cho
Ngoài-8 (thiếu thư mục `state/` thì mọi lượt thoát 0, báo «lượt trước còn chạy», không cảnh báo nào được gửi) và Ngoài-13
(catch nuốt mọi lỗi mở khoá; xoá khoá trước khi mở «wx» làm mất tính loại trừ). Hàng phải xong TRƯỚC bước cài lịch 5′
(VH1b): cài lịch khi hai lỗi này còn là cài một bộ báo động có thể câm. Thiết kế: `design.md` cùng thư mục.

## Criteria

### AC-1 — Thiếu thư mục trạng thái: tự tạo và vẫn gửi
Given gốc chạy mới không có thư mục chứa tệp trạng thái, một điều kiện đỏ (s03), `gh` giả kho riêng tư,
When chạy một lượt,
Then thư mục được tạo, sổ `gh` giả có đúng một lời gọi mở khoá s03, tệp trạng thái được ghi, thoát 0, và không dòng nào chứa
«lượt trước còn chạy».

### AC-2 — Lỗi khoá không phải «đang có lượt khác»: chạy không khoá và báo thành điều kiện có tên
Given khoá lượt không mở được vì lý do khác tệp khoá đã có — (a) một đoạn của đường tệp trạng thái là TỆP (ENOTDIR),
(b) thư mục trạng thái chỉ đọc (EACCES) — và một điều kiện đỏ (s03),
When chạy một lượt, rồi lượt thứ hai cùng lỗi, rồi khoá lành lại hai lượt liền,
Then lượt lỗi: dòng đầu là `canh-bao: LỖI KHOÁ <mã lỗi hệ thống> — chạy không khoá`; điều kiện s03 vẫn được xét và gửi; điều
kiện có tên `khoa-luot-hong` đỏ và mở đúng một issue khoá `khoa-luot-hong`, nội dung theo khuôn đóng chỉ mang tên điều kiện,
giờ và mã lỗi (không đường dẫn); tệp trạng thái không ghi được thì có thêm dòng `canh-bao: LỖI GHI TRẠNG THÁI <mã lỗi>`
thay vì lượt chết vì ngoại lệ; mã thoát 5; không dòng nào chứa «lượt trước còn chạy». Lượt lỗi thứ hai: 0 lời gọi mở mới
(khử trùng của VH1). Khoá lành hai lượt liền: issue `khoa-luot-hong` đóng theo luật hồi hai lượt của VH1. Lượt nhường vì
«đã có lượt khác» (AC-3) không bao giờ làm `khoa-luot-hong` đỏ.

### AC-3 — Khoá còn mới của lượt khác: nhường, không đụng khoá
Given tệp khoá của lượt khác, tuổi dưới 15 phút,
When chạy một lượt,
Then thoát 0 với dòng «lượt trước còn chạy», 0 lời gọi `gh`, và sau lượt tệp khoá vẫn còn với cùng inode và cùng mtime.

### AC-4 — Khoá cũ (từ 15 phút) của lượt chết: chiếm lại rồi trả
Given tệp khoá tuổi đúng 15 phút và một điều kiện đỏ,
When chạy một lượt,
Then lượt chạy trọn (đúng một lời gọi mở khoá s03) và sau lượt không còn tệp khoá nào (kể cả khoá chiếm `*.chiem`); khoá tuổi
14′59″ thì nhường như AC-3 (ô biên hai phía).

### AC-5 — Lượt giành khoá: đúng một lượt giữ
Given (a) xen kẽ tất định hai bên: lượt A đã thấy khoá cũ, và trước khi A chiếm, lượt B chiếm xong và giữ khoá mới;
(b) xen kẽ tất định ba bên: A và B cùng thấy khoá cũ, B chiếm xong, và trong lúc A đang ở bước chiếm thì lượt C mở khoá;
(c) hai tiến trình thật khởi động cùng lúc, không có khoá sẵn, `gh` giả chậm để hai lượt chắc chắn chồng nhau, lặp 20 cặp,
When các lượt đi qua bước lấy khoá,
Then (a) A nhường và khoá của B còn nguyên cùng inode; (b) tối đa một trong B, C giữ khoá và sau cùng không còn tệp
`*.chiem` hay tệp khoá mồ côi; (c) mỗi cặp đúng một tiến trình in «lượt trước còn chạy» và đúng một lời gọi mở khoá s03.

### AC-6 — Lượt chỉ trả khoá của chính nó
Given lượt A đang giữ khoá, rồi khoá bị lượt B chiếm lại (thay bằng tệp khoá mới khác inode) trước khi A xong,
When A trả khoá,
Then tệp khoá của B còn nguyên cùng inode.

### AC-7 — Không hồi quy VH1, mã thoát được khai
Given bộ test của VH1 (`scripts/canh-bao-day.test.mjs`, mọi ca VH1-AC-*),
When chạy trọn tệp test,
Then mọi ca xanh; chú thích mã thoát đầu `scripts/canh-bao-day.mjs` khai mã của AC-2 đúng bằng mã lượt trả về.

## Coverage

Ba trục, liệt trực tiếp (không gian nhỏ, đếm được từ đoạn khoá lượt của `chayLuot`):

- Trục A — thư mục trạng thái: có [AC-3, AC-4, AC-5, AC-6] · thiếu, tạo được [AC-1] · không tạo / không ghi được [AC-2]
- Trục B — tệp khoá lúc vào lượt: không có [AC-1, AC-5c] · có, dưới 15′ [AC-3, AC-4 biên 14′59″] · có, từ 15′ [AC-4, AC-5a, AC-5b]
- Trục C — lỗi mở khoá: EEXIST [AC-3, AC-5] · ENOENT (thiếu thư mục) [AC-1] · ENOTDIR, EACCES [AC-2]
- Trục E — điều kiện `khoa-luot-hong`: mở [AC-2] · lặp không mở trùng [AC-2] · hồi đóng [AC-2] · không đỏ khi nhường [AC-2]
- Trục D — vòng đời khoá: lấy [AC-1, AC-4] · nhường [AC-3, AC-5] · trả của mình [AC-4] · không trả của người [AC-6]
- Hồi quy: hành vi cũ của VH1 [AC-7]
- Thước CE: mỗi ô có ≥ 1 AC. `[CE chưa kiểm chứng]` ô EROFS, ENOSPC: không dựng được trong thư mục tạm, cùng nhánh mã với
  EACCES (mọi lỗi khác EEXIST).

## Out of scope

- Issue mồ côi khi mất tệp trạng thái lúc điều kiện đã hồi (Ngoài-1, 4, 9, 14 của VH1) — đã ghi Known limits; việc riêng.
- Cài lịch chạy 5′ trên máy thu (VH1b) — cần lời riêng của Mạnh.
- Bật cảnh báo lỗi job (`JOB_BAT`) và các mục Ngoài-5, 15 — chờ VH5.
- Báo động cho chính mã thoát 5 (ai đọc log launchd) — thuộc VH1b khi cài lịch.

## Notes

- Quyết định thiết kế (GS phán 01/12, yêu cầu P3-238): lỗi khoá khác «đã có lượt khác» thì lượt vẫn chạy không khoá và báo
  chính lỗi khoá thành điều kiện có tên `khoa-luot-hong`; dừng lượt là câm đúng lúc máy đang hỏng, chạy trùng đã có khử trùng
  theo tên điều kiện. «Đã có lượt khác» vẫn nhường như cũ.

- Ngoài-2 và Ngoài-6 của VH1 (trùng gửi khi hai lượt sát nhau) cùng gốc với Ngoài-13 và hết theo AC-5; dòng Known limits của
  chúng ở VH1 giữ nguyên (hồ sơ VH1 đã ký).

- Known limits — chọn ở Cổng Bằng chứng 2026-12-04:
  - Ngoài-1: Khi không lưu được sổ trạng thái, lời nhắc 24 giờ có thể bị gửi lại ở mọi lượt 5 phút.
  - Ngoài-2: Khi không lưu được sổ trạng thái, lỗi khoá lượt chỉ được báo một lần, không được nhắc lại.
  - Ngoài-4: Khi không lưu được sổ trạng thái, tin nhắc và tin đóng của điều kiện cũ có thể lặp mỗi lượt.
  - Ngoài-5: Khi khoá hỏng và sổ không lưu được, chỉ có một tin đầu rồi im dù lỗi kéo dài nhiều ngày.
  - Ngoài-6: Nếu tệp khoá chiếm cũ không xoá được, mọi lượt nhường mãi và bộ cảnh báo im lặng cho tới khi xoá tay.
