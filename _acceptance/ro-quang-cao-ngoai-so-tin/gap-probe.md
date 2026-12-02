---
slug: ro-quang-cao-ngoai-so-tin
at: 2026-12-01T09:00:00Z
verdict: findings
p0: 1
p1: 4
p2: 0
---

# Gap-probe — ro-quang-cao-ngoai-so-tin

Tác tử context sạch đọc design doc, contract, evals, decisions, ô cơ hội và tệp bài học (không đọc mã). Một lượt, không probe lại.

## Findings

| Sev | Artifact | Thiếu gì | Kịch bản fail | Thước đo | Xử lý |
|---|---|---|---|---|---|
| P0 | contract (sổ d-2, d-7) | Loại bài trước gom làm tin rời cổng thật mà sổ ghi máy quyết, kho_dao false; Hỏi-2 bỏ sót tin rời vì bài tìm có chữ bán; AC-4 không đếm tin nhãn tìm | Mạnh ký theo số rổ cộng quảng cáo, đêm sau số tin công khai giảm thêm phần bài tìm không ai duyệt | Dòng thay d-2 kho_dao true; Hỏi-2 gồm tin nhãn tìm; AC-4 tách số rời theo nhãn kèm đối chứng | fixed: sổ d-9 thay d-2 (chi-nguoi, kho_dao true), d-10 thay Hỏi-2; AC-4 và E4 tách ro, quang-cao, tim, đối chứng tim > 0 |
| P1 | contract AC-4, AC-8 | Căn giá tốt (offer_price_rank) và API listings không qua VISIBLE mà AC-4 chỉ đếm VISIBLE | Tin rổ còn trong Căn giá tốt sau transform mà E4 xanh | Đếm thêm offer_price_rank sau 420 trên bản chép; ô kiểm sau cho Căn giá tốt và API listings | fixed: AC-4 và E4 chạy 420 và đếm offer_price_rank = 0; AC-8 thêm hai ô kiểm sau; API listings đọc view sale_offers đã có trong phép đếm tin sống |
| P1 | contract AC-2, E2 | Tập quảng cáo do chính luật rút ra và không ghim băm | Luật khớp 100% trên tập tự chọn kéo tỉ lệ chung qua 95% | Ghim băm trước S3, rút độc lập với luật, ngưỡng 95% trên riêng 198 bản | fixed: AC-2 và E2 viết lại; Hỏi-1 (d-11) nêu cách rút |
| P1 | contract AC-4, AC-5, E4, E5 | So trước/sau trên một bản lẫn trôi dữ liệu với tác động mã | AC-5 đỏ oan vì tin nghỉ het_trong_luot không nhãn; số chạy thử sai | Hai bản chép giống nhau, nền chạy mã main, nhánh chạy mã nhánh, lấy hiệu | fixed: AC-4, AC-5, E4, E5 viết lại; sổ d-12 |
| P1 | evals E6, E7, E8 | Không ca đi trọn 600 → data-flow-queries → Sankey; fixture app viết tay | 600 ghi tên khoá khác fixture, cả ba eval xanh mà màn Ops hiện 0 | Fixture app sinh từ đầu ra 600 thật, itest so fixture với 600 mới | fixed: AC-6, AC-7, E6–E8 dùng fixture sinh từ 600; sổ d-13 |

Ghi chú thêm của tác tử, đã xử lý cùng lượt: `evidence/chay-thu.md` nay do E4 ghi (`--ghi-evidence`); ca số 0 vẫn hiện nút vào E7;
vế «đếm > 0 khi có» của AC-5 đã bỏ.
