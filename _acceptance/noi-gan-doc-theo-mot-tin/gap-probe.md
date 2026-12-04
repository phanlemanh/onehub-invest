---
slug: noi-gan-doc-theo-mot-tin
at: 2026-12-04T17:05:00Z
verdict: findings
p0: 3
p1: 2
p2: 0
claims_input: ok
---

## Findings

| Sev | Artifact | Thiếu gì | Kịch bản fail | Thước đo | Xử lý |
|---|---|---|---|---|---|
| P0 | contract (sổ d-20261204T161919Z-2) | Dòng chọn lối (b) ghi nguồn muc-tieu nhưng trích chính contract.md của vòng — căn cứ vòng tròn; lời phán thật của GS 04/12 không được trích [quy-uoc-nhom-do-theo-nhom#F1] [ghi-suy-ra-tu-quy-uoc-nhom#F2] | Người ký tưởng mục tiêu đã quyết lối (b); a1, a2 không còn dấu căn cứ | Dòng sổ mới thay d-…-2 trỏ lời phán GS và lý do bác a1, a2 | fixed: dòng d-20261204T162017Z-7 supersedes -2, nguồn mot-loi, lối chết nêu tệp offers-public.ts trong paths HG1, CG11, CG12 và lời GS bác a1, a2 04/12 |
| P0 | design · contract (sổ d-20261204T161919Z-5) | «Một điểm làm tươi» ghi mot-loi, nhưng reassign-areas, PL38, ghi toà GT0 là làn Claude — hook ở đó không phạm làn; lối khác còn sống | Gate duyệt như máy đã quyết; sau lượt làn Claude trang máy thu hiện nơi gắn cũ tới 15′ | Hỏi GS ba lối kèm độ trễ và tệp chạm | human-gate1: thành Hỏi-1 (GS) ba lối, supersedes -5; contract Notes và design sửa theo |
| P0 | contract (sổ d-20261204T161919Z-3) | «Giữ registry_buildings dạng view» ghi mot-loi nhưng lối bảng hoá vẫn sống | E6 đỏ ở S4 thì mở lại S1 mà Gate 1 chưa thấy lựa chọn | Hỏi kèm điều kiện lật do E6 in | human-gate1: thành Hỏi-2 (GS) supersedes -3, khuyên giữ view, điều kiện lật E6 tổng > 45′ hay p95 > 300 ms |
| P1 | design · contract (AC-4) | Lời hứa độ trễ không có thước; không ca lối thoát sớm của cloud-sync.sh; không đọc được tuổi bản làm tươi | Bảng máy thu đứng yên mà không gì đỏ | Tuổi bản làm tươi đọc được, kiểm sau áp đỏ khi > 30′ | fixed: AC-4 và E4 thêm ghi giờ làm tươi + kiểm tuổi (ca cấy giờ cũ đỏ); design ghi cloud-sync.sh chạy mọi bước qua job-step.sh nên không có lối thoát sớm bỏ bước làm tươi |
| P1 | evals (E3) | Kết nối A tự chép giao dịch thay vì gọi hàm thật; chiều đỏ là bản thử của test | Hàm thật dùng khoá mạnh mà E3 vẫn xanh | A gọi đúng lam_tuoi_offer_registry_link(); chiều đỏ thay hàm thật bằng bản TRUNCATE | fixed: E3 sửa đúng như thước đo |
