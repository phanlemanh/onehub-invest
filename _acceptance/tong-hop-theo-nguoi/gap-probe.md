---
slug: tong-hop-theo-nguoi
at: 2026-12-01T11:40:00Z
verdict: findings
p0: 1
p1: 2
p2: 2
claims_input: ok
---

## Findings

| Sev | Artifact | Thiếu gì | Kịch bản fail | Thước đo | Xử lý |
|---|---|---|---|---|---|
| P0 | design | Dòng sổ chọn khoảng giá p25–p75 ghi mot-loi, chỉ chứng min/max và trung bình chết; p10–p90, trung vị đơn còn sống | Người ký tưởng p25–p75 là lối duy nhất; đổi sau phải sửa cột và test | Dòng chi-nguoi mới supersedes thành Hỏi trên thẻ | human-gate1: thành Hỏi-2 (supersedes d-20261201T112350Z-5), nháp theo khuyến nghị p25–p75 kèm trung vị; contract thêm mục «Câu hỏi ở Cổng Phạm vi» |
| P1 | contract | E9 so câu SELECT với probe, không so hai bảng đã ghi; bảng tuần không có đếm độc lập trên dữ liệu thật | INSERT lệch cột cùng kiểu lọt, ngưỡng «bảng khớp» coi như đạt | `--doi-chieu --bang` so hai bảng đã ghi; probe thêm phần (người, tuần) | fixed: AC-9, E9, design CLI thêm `--bang` và phần theo tuần; Đường đo ghi `--bang` là lệnh kiểm sau của hồ sơ áp |
| P1 | evals | Fixture cấy tay party_roles theo khuôn bên đọc; probe cùng giả định nối khoá | Khoá một nguồn khác khuôn → cả hai bên 0 tin, E9 xanh, NG3 ẩn nhầm môi giới | Neo số dòng và tỉ lệ nối vào đếm thẳng; fixture qua writer thật | fixed: E1 dựng người và vai bằng `dungNguoi` thật từ tin cấy; E9 neo số dòng = count(parties không merged) đếm thẳng và tỉ lệ khoá vai nối được tin ≥ 99,5 % (S1 168.927/168.927) |
| P2 | design | «Tin sống» có gồm `unknown` không; biên 30 ngày và 13 tuần chưa chốt | 430 và probe lệch chung theo một cách hiểu, NG2 nhãn lệch một ngày/tuần | Chốt nghĩa + ca biên | fixed: design «Nghĩa chốt» (sống = retired_at IS NULL, `n_offers_active` chỉ active; 30 ngày = ngày VN trong (as_of−30, as_of]; 13 tuần = tuần chứa as_of + 12 trước); AC-1, E1, E5 thêm ca biên |
| P2 | contract | Trọng số tiem-nang-v1 là Hỏi-1 trong sổ mà contract trình như đã chốt | Người ký tưởng 0,6/0,4 đã duyệt | Mục câu hỏi trong contract | fixed: contract mục «Câu hỏi ở Cổng Phạm vi» (Hỏi-1, Hỏi-2) nêu AC/E đổi gì khi chọn lối khác; design gắn nhãn Hỏi-1 |
