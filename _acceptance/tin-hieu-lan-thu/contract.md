---
schema_version: 1
feature: Máy thu ghi mốc lần thu gần nhất của S03 và S05 ra một tệp trên đĩa, kể cả lần kiểm không có bài mới, để phân biệt «nguồn vẫn đang được kiểm mà không có bài» với «bộ thu đã đứng»
slug: tin-hieu-lan-thu
owner: phanlemanh@gmail.com
risk_tier: T2
surfaces: [cli]
status: signed-off
veto_state: mo
veto_opened_at: 2026-12-21T16:41:21Z
approved_by:
approved_at:
---

# Acceptance Contract: tin-hieu-lan-thu

## Context

Thước độ tươi của S03 và S05 hôm nay đo theo bài mới nhất, nên một đêm vắng bài trông giống hệt một bộ thu đã đứng. Việc này
cho máy chủ thu (cổng 9210, chỉ nghe trên máy này) ghi thêm một tệp cho mỗi nguồn, có hai mốc tách nhau: lần kiểm gần nhất và
lần gần nhất có tin mới. Lần kiểm không có bài đến từ hai đường: lô gửi lên toàn tin trùng, và một lời gọi rỗng mà script nhịp
tim S03 (chạy 15 phút một lần) gửi khi mọi tài khoản thu đang nối. Hàng này chỉ ghi tín hiệu; bên đọc (thước độ tươi, trang
Ops) là mục chờ ON17, mở sau khi việc này vào main.

Source input: hàng ZC7 của `docs/plan/lo-trinh.json`; kênh điều phối `claudedp-1712-6` và bốn lần mở lại của nó. Mã do phiên ZV
(làn ZCode) viết: nhánh `zcode/zv-zc7-tin-hieu-lan-thu` @1b875a31aa62c4b0dc23936d05c67f6ee85f94b2; LL chỉ sửa thêm câu mô tả trong DATA-CONTRACT và một
chú thích của script nhịp tim.

## Criteria

- AC-1: Given máy chủ thu nhận một lô hợp lệ có tin mới của S03 hoặc S05, When lô được nhận, Then tệp
  `lan-thu-gan-nhat__<mã nguồn>.json` trong thư mục trạng thái có mốc lần kiểm, số tin mới, số tin trùng của lô, và giờ có tin
  bằng đúng mốc ấy; hai nguồn ghi hai tệp riêng, không đè nhau.
- AC-2: Given nguồn đã có một lô có tin, When tới một lần kiểm không có bài mới (gửi lại đúng lô ấy, hoặc một lô rỗng),
  Then mốc lần kiểm lớn hơn hẳn mốc trước, còn số tin và giờ của lần có tin gần nhất giữ nguyên; lô rỗng không thêm tin vào bộ
  đệm và tự nó không sinh bản thu nào.
- AC-3: Given một lô của bộ gửi ngoài danh sách theo dõi, hoặc lô rỗng thiếu tên bộ gửi hay tên nhóm, When gửi lên,
  Then trường hợp đầu được nhận mà không ghi tệp tín hiệu nào (kể cả lô có tin, và tên bộ gửi trùng tên sẵn có của ngôn ngữ như
  `constructor`), trường hợp sau bị từ chối (400); tệp tín hiệu hỏng hay mang khuôn lạ thì bộ đọc trả «chưa có», không ném lỗi,
  giữ bản hỏng sang đuôi `.hong` và ghi một dòng log.
- AC-4: Given script nhịp tim S03 chạy trọn vẹn trên HOME tạm, When mọi tài khoản đang nối, Then nó gửi đúng một lời gọi rỗng
  tới máy chủ thu; khi mất nối thì không gửi; khi máy chủ thu tắt hay trả mã khác 202 thì log nhịp có đúng một dòng
  `beat lan-thu <mã>`, không có khoá trong log; mọi ca vẫn thoát 0 và ghi dòng nhịp như trước. Bộ nghiệm thu cũ của script này (hồ sơ `l6d-down-keo-dai-ly-do`) vẫn 26/26.
- AC-5: Given DATA-CONTRACT, When so với tệp mà máy chủ thật ghi ra, Then ví dụ trong hợp đồng có đúng sáu trường của tệp, đúng
  phiên bản khuôn 2 và đúng tên tệp; khuôn bản thu thô không đổi.
- AC-6: Given nhánh so với điểm chung `origin/main`, When liệt kê tệp đổi, Then ngoài vật hồ sơ chỉ có tám tệp của làn thu; mã
  mới không chạm bảng `stg_*` hay DB, không gọi lệnh gửi tin hay lệnh nhóm nào của gateway, địa chỉ gọi mặc định chỉ là máy
  này; không chạm `collector/openclaw/`, plist hay migration. Trọn bộ test của `collector/` xanh, từ 321 ca.

## Coverage

Hai trục: loại lần kiểm × điều gì đổi trong tệp. Bộ gửi thật chỉ có hai (S03 qua hook, S05 qua bộ thu Facebook).

| Lần kiểm | Mốc kiểm | Số tin, giờ có tin | Đo ở |
|---|---|---|---|
| Lô có tin mới | nhích | thay mới | AC-1 |
| Lô toàn tin trùng | nhích | giữ | AC-2 |
| Lô rỗng từ nhịp tim, mọi tài khoản nối | nhích | giữ | AC-2, AC-4 |
| Nhịp tim lúc mất nối | đứng yên | giữ | AC-4 |
| Nhịp tim lúc máy chủ thu tắt | đứng yên | giữ | AC-4 |
| Bộ gửi lạ, kể cả tên `constructor` | không có tệp | không có tệp | AC-3 |
| Lô rỗng thiếu trường | không có tệp | không có tệp | AC-3 |
| Tệp cũ hỏng hay khuôn lạ | ghi mới | bản hỏng giữ ở `.hong` | AC-3 |
| Lần đầu, chưa từng có tin | nhích | số 0, giờ trống | AC-1, AC-2 |

Ai đọc đầu ra này phía sau: chưa có bên nào; ON17 (thước độ tươi theo lần thu) sẽ đọc.

Bỏ morphological-scan — hai trục liệt kê tay ở trên (entry sổ quyết định).

## Out of scope

- Bên đọc tín hiệu (thước độ tươi, cảnh báo, trang Ops): mục chờ ON17.
- S05 gửi lời gọi rỗng khi một lượt ra 0 bài: thuộc tệp bộ thu Facebook, làm ở BT13. S05 đang tạm dừng.
- Các nguồn khác (S01, S02, S06…): đã có bản thu mỗi lượt nên không cần mốc này.
- Dựng lại `collector/dist` và khởi động lại máy chủ thu: cần lời Mạnh riêng, xem `trien-khai.md`.

## Notes

- «Lần kiểm» của S03 nghĩa là mọi tài khoản thu đang nối tại nhịp tim, không phải «đã đọc hết các nhóm»: tài khoản nối mà hook
  không đẩy tin thì mốc vẫn nhích. Ca «nối mà im» do lớp cảnh báo im lặng 24 giờ có sẵn trong script bắt; bên đọc ON17 phải đọc
  cả hai mốc.
- Lời gọi của nhịp tim để khoá của máy chủ thu trong tham số `curl`, nên tiến trình cùng máy đọc được trong lúc gọi (tối đa 8
  giây mỗi 15 phút). Máy một người dùng, khoá chỉ dùng được trên máy này.
- Khi bộ đệm đã đủ ngưỡng (lượt xả trước hỏng), lô rỗng cũng kích việc xả như mọi lô khác: tin thật đang chờ được ghi sớm hơn
  lượt 60 giây, không sinh bản rỗng.
- Mốc được ghi không chờ: máy chủ bị tắt đúng vài mili giây sau khi nhận lô thì mất một lần ghi mốc; tin không mất.
- Máy thiếu tệp khoá của máy chủ thu thì nhịp tim bỏ lời gọi mà không ghi dòng log nào.
- Bộ đọc chỉ xét phiên bản khuôn, không xét từng trường; tệp chỉ do máy chủ thu ghi. Hỏng lần hai thì bản `.hong` trước bị đè.
- Một ca test cũ của máy chủ thu đổi kỳ vọng có chủ ý: lô rỗng đủ tên trước bị 400, nay được nhận (202) vì đó là lời gọi của nhịp tim.
- Dặn bên đọc: `mocCoTin` trống nghĩa là «chưa từng có tin», hoặc «tệp vừa hỏng và được ghi mới, chưa có lô có tin nào từ đó».
- Dặn bên đọc: `tinMoi` là số của lô cuối có tin, không phải của cả lượt thu (hook S03 gửi từng tin, S05 gửi mỗi nhóm một lô).
- Số trên màn: hàng nền, chưa màn nào đọc. Đo sau triển khai: tệp tín hiệu S03 có mốc cách hiện tại không quá 16 phút, kể cả
  lúc không có bài mới.
