---
slug: nang-nextjs-16-4-2
at: 2026-11-18T21:53:06Z
verdict: findings
p0: 1
p1: 4
p2: 0
---

# Phản biện context sạch

## Findings

| Sev | Artifact | Thiếu gì | Kịch bản fail | Thước đo | Xử lý |
|---|---|---|---|---|---|
| P0 | contract, evals | AC-4 chỉ đo chiều chặn, không có đối chứng dương cho phiên hợp lệ; mã từ chối của API ops không ghim | Proxy trên 16.4.6 không nhận phiên hợp lệ, Ops bị khoá hoàn toàn mà E4 vẫn xanh | Đăng nhập tài khoản ops thử, trang và API ops phải 200; không phiên ghim đúng mã | fixed: thêm đăng nhập tài khoản thử vào phần proxy của probe, AC-4 và E4 ghi rõ; mã ghim 401 |
| P1 | contract, evals | AC-3 không buộc phản hồi thật sự được nén, không buộc 200 và có dữ liệu | API trả 500 hoặc thân rỗng, phần nén không được chạy tới mà E3 vẫn xanh | Status 200, có dòng dữ liệu, gzip nhận gzip, br nhận br | fixed: probe đòi đủ bốn điều; E3 trên 16.4.2 nay phải đỏ |
| P1 | design | Dòng sổ coi 16.4.6 là lối duy nhất dù 16.4.5 cũng hết lỗ hổng, và 16.4.6 kéo theo tự nén lên production | Cổng Phạm vi duyệt phần tự nén mà không biết có thể tránh | Nêu 16.4.5 là lối khác, đưa vào câu cho người | fixed: dòng sổ mới thay dòng cũ, kho_dao true, thêm câu 2 trong cau-cong-pham-vi.md |
| P1 | evals | Lời «npm audit không còn mục next» thiếu đối chứng; E2 ghi năm chỗ trong khi AC-2 đòi sáu | Registry lỗi làm E2 xanh giả; eslint-config-next cài lệch không bị bắt | Đo đủ sáu cặp; audit không có trường error; lock 16.4.2 phải bị báo next | fixed: thêm cặp thứ sáu và đối chứng lock của main |
| P1 | contract, evals | E1 không ghim SecurityFatalError ở đối chứng, không đo build không biến agent; câu Coverage mâu thuẫn với quyết định giữ rào | Đối chứng đỏ vì lỗi cài vẫn được tính; build của người hỏng không eval nào bắt | Ghim SecurityFatalError, đếm cảnh báo, thêm lượt không biến agent, sửa câu Coverage | fixed: đã sửa probe, AC-1, E1 và câu Coverage |
