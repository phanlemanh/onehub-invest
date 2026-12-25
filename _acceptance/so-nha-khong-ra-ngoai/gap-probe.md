---
slug: so-nha-khong-ra-ngoai
at: 2026-12-23T09:38:12Z
verdict: findings
p0: 1
p1: 4
p2: 0
---

## Findings

| Sev | Artifact | Thiếu gì | Kịch bản fail | Thước đo | Xử lý |
|---|---|---|---|---|---|
| P0 | contract, evals | AC-7 đòi tin có tên đường mang số không đổi, nhưng ô ghép số hẻm với tên ấy phải đổi; không bảng nào có ô ghép | «Hẻm 45 Đường số 10»: làm đúng AC-3 thì E7 đỏ; bảo vệ trọn ô thì «12 Đường số 7» lọt số 12 mà mọi bảng vẫn xanh | 12 họ × 3 tiền tố viết trước | fixed: AC-2, AC-7 nói «phần tên còn nguyên trong đầu ra»; E2 thêm ma trận 36 ô, chiều đỏ hai phía |
| P1 | design, contract | Số có gạch chéo vừa là ngày vừa là số nhà, danh sách ngày kết bằng dấu ba chấm | «30/4 Phan Văn Hớn» và «Trần Phú 30/4» là số nhà mà được bảo vệ như ngày | danh sách ngày đóng, bảng 2 × 5 chỗ đứng | fixed: mười ngày ở AC-2, luật «trọn phần tên của đoạn» ở AC-1; E1 thêm 10 ô |
| P1 | contract, decisions | Số trần ở cuối tên được giữ mà không có số đếm; câu trích của sổ nói ngược lựa chọn | «Phan Trung 123» vẫn ra ngoài trong khi thẻ ghi còn tối đa 30 | đếm trước cổng, in dòng riêng | fixed: đếm trước cổng, 8.899 tin API và 3.456 tin trang tin, nhiều nhất 817 và 336 có thể là số nhà; ghi ở Out of scope và thẻ; sổ có dòng thay với căn cứ đúng; E7 in dòng riêng |
| P1 | contract | Câu «Mạnh chọn khác thì sửa AC-3, AC-5» khai thiếu tiêu chí phụ thuộc | Chọn chỉ bỏ số nhà mà AC-7, AC-8 vẫn đòi hết số ngõ | bảng lựa chọn × tiêu chí | fixed: mục «Chọn khác thì sửa gì» |
| P1 | evals | Không ô nào đo «Lý Thường Kiệt» không đổi; E7 không đo tên đường mất chữ | «Lý Thường Kiệt 123/4» ra «Kiệt Lý Thường» mà mọi phép đo xanh | 5 ô viết trước, bất biến giữ đủ từ chữ trên mọi tin | fixed: E3 thêm 5 ô và chiều đỏ; E7 thêm «mất chữ của tên đường: 0» |
