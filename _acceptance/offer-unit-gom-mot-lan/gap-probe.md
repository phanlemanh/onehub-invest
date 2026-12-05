---
slug: offer-unit-gom-mot-lan
at: 2026-12-03T14:54:54Z
verdict: findings
p0: 0
p1: 5
p2: 3
---

## Findings

| Sev | Artifact | Thiếu gì | Kịch bản fail | Thước đo | Xử lý |
|---|---|---|---|---|---|
| P1 | contract | Không nói cách đổi giữa hai bản view | Dựng bản mới ở chỗ khác, nơi đọc vẫn đọc bản cũ, so ra xanh giả | viewdef in trước mỗi lượt | Sửa: đổi tại chỗ, kiểm viewdef, thêm đối chứng AC-4 |
| P1 | contract | «Phần số mốc chậm thêm» không nói so với gì | So câu 600 với chính nó | 600 đủ trừ 600 nền, cùng view 160 | Sửa: định nghĩa rõ ở AC-3 |
| P1 | contract | Lợi thế bộ nhớ đệm, không có mức tải bỏ lượt | Bản chạy sau luôn nhanh hơn | làm nóng, đảo thứ tự, tải trên 8 thì bỏ | Sửa: AC-3 |
| P1 | contract | Hai bên có thể bằng nhau vì cùng bằng 0 | Không tin nào gắn căn mà vẫn xanh | unit_linked, stack_linked trên 0; đối chứng hạ một tin | Sửa: AC-2 |
| P1 | contract | Chốt chỉ kiểm view tồn tại | DB chỉ có 131 vẫn lọt, âm thầm nhận luật 138 | ca chỉ có 131 | Sửa: chốt kiểm can_pb, AC-5 |
| P2 | evals | EXPLAIN view riêng khác kế hoạch trong 600; nút CTE Scan dễ nhầm | Đọc nhầm nút | Aggregate dưới CTE gom, hai câu thật | Sửa: AC-3 |
| P2 | evals | Thiếu điều kiện tối thiểu của bản chép, mức đạt và mức lùi khi áp | Đo trên bản thiếu bảng | dừng mã 2 nêu tên | Sửa: cách đo chung, AC-6 |
| P2 | design | Nơi đọc view chưa kê đủ; tệp kế hoạch không có trong cây | Bộ test 131 chưa chạy với 160 | kê nơi đọc, chạy thêm 160 | Sửa: Coverage, AC-5, dẫn sha |
