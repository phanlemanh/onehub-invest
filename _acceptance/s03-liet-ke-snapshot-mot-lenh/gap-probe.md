---
slug: s03-liet-ke-snapshot-mot-lenh
at: 2026-12-04T16:15:00Z
verdict: findings
p0: 1
p1: 2
p2: 5
claims_input: ok
---
## Findings

Phản biện ngữ cảnh sạch 04/12 (tác tử đọc, chỉ đọc hồ sơ, probe và khối mã liên quan). Chấm lại 04/12 18:20Z trên đầu nhánh ZV 5e0323bb9.

| Sev | Artifact | Thiếu gì | Kịch bản fail | Thước đo | Xử lý |
|---|---|---|---|---|---|
| P0 | contract | Không eval nào chứng nhịp nạp hết TIMEOUT; vòng nạp vẫn cắt mốc bằng basename và sed, sinh tiến trình con cho mọi thư mục kể cả đã nạp | Khối liệt kê 0,4 s mà mỗi nhịp vẫn mất khoảng 125 s cho 42.008 thư mục trước khi nạp; eval vẫn xanh | AC-2 đo trọn phần trước nạp (liệt kê + vòng lọc mốc), trần 10 s ở LC_ALL=C | fixed: AC-2 và E3 đo trọn phần trước nạp (TRUOC-NAP-CHAM); ZV sửa ở 133a49bb9 (TS=${SNAP##*__} ở hai script); E3 trên cây thật 42.056 thư mục: 1,0 s và 0,8 s (trước sửa 124,8 s và 126,6 s) |
| P1 | evals | Ca «lượt lành gọi ĐÚNG MỘT lần ở cuối» không kiểm vị trí «ở cuối» | Đặt khối transform trước vòng nạp mà test vẫn xanh | Phép cấy dời khối lên trước vòng thu, đòi ca lượt lành đỏ | fixed: --cay-s06 thêm cấy dời (CAY2-KHONG-DO); ZV thêm assert transform sau dòng import cuối ở 133a49bb9; E4 nay đỏ đúng ca lượt lành khi dời |
| P1 | probe | Thứ tự sort phụ thuộc locale, probe không ghim | Phiên chấm có LANG khác launchd, so sai thứ tự mà vẫn xanh | So ở cả locale phiên chấm và LC_ALL=C | fixed: --mau so hai locale; --that so cũ ↔ mới ở LC_ALL=C, in bản mới ở locale phiên chấm để đối chiếu, hai locale đọc chung một danh sách find |
| P2 | script | Danh sách rỗng sinh một cảnh báo rỗng | Cây rỗng in một dòng cảnh báo trống | Ca cây rỗng ba bản trùng nhau | không phải lỗi: bản cũ cũng in đúng một cảnh báo rỗng; --mau thêm ca cây rỗng; NF==0 ZV thêm ở 133a49bb9 đã gỡ ở 5e0323bb9 (BÁO claudedp-0412-8) |
| P2 | evals | Ca «RC khác 0 giữ nguyên» chỉ dùng RC=1 | RC=2 bị đổi mà test không bắt | Thêm ca RC khác 1 | ngoài phạm vi, ghi ở Coverage: script không có nhánh nào đặt RC khác 0 và 1 trước bước (c) |
| P2 | probe | Thời gian bản mới gồm find, bản cũ chạy trước làm ấm cache | Bản mới được lợi cache, số đo lệch | Bản mới chạy trước, đo trọn phần trước nạp | fixed: bản mới chạy trước bản cũ; trần đo gồm find, đúng chi phí nhịp thật |
| P2 | probe | Chỉ so khối liệt kê, dòng ngoài khối không đối chiếu | Dòng khác của vòng nạp đổi mà probe không thấy | Trích thêm dòng cắt mốc từ HEAD | một phần: probe trích dòng cắt mốc của vòng nạp từ script ở HEAD; phần còn lại của vòng nạp nằm trong Out of scope, do ba tệp test (E1) giữ |
| P2 | probe | Tên có khoảng trắng, phiên bản awk không in | awk khác bản cho kết quả khác | In đường và phiên bản awk | fixed một phần: probe in dòng awk; tên có khoảng trắng ngoài phạm vi (bộ thu không đặt tên như vậy, vòng cũ cũng tách theo khoảng trắng) |
