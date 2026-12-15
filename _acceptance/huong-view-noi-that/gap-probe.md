---
slug: huong-view-noi-that
at: 2026-12-02T03:58:00Z
verdict: findings
p0: 4
p1: 1
p2: 0
---
## Findings
| Sev | Artifact | Thiếu gì | Kịch bản fail | Thước đo | Xử lý |
|---|---|---|---|---|---|
| P0 | evals | E8 và Given AC-8 chạy trên DB máy thu chỉ đọc, nơi chưa áp 156 và chưa có phát biểu mới | deals.ts gặp 42703 rơi câu cloud, ẩn bốn ô, E8 FAIL dù code đúng; tự áp 156 thì phạm chỉ đọc | E8 chạy trên DB của lượt E9 dựng; kiểm trước bốn cột, thiếu thì BLOCKED | fixed: AC-8 Given + E8 bước 1 trỏ DB của lượt oneinvest_suite_hvndo do E9 dựng, kiểm trước bốn cột (BLOCKED khi thiếu); hvn_do giữ DB đó |
| P0 | contract | AC-9 có lối «pháp lý chưa đo» và E2 đòi phát biểu cho mã pháp lý chưa có nhãn | Ký CG12 khi ngưỡng SỐNG pháp lý ≥ 40% chưa từng đo; ô pháp lý E2 điền theo ý người viết test | Bỏ lối chưa đo hoặc thêm Hỏi; E2 kỳ vọng chua-nhan khi chưa nhãn | fixed: AC-9 bỏ lối «chưa đo» — pháp lý đếm mọi phát biểu đã có (chữ, và mã khi có nhãn), dưới 40% là đỏ; AC-2/E2 kỳ vọng lý do bỏ chua-nhan cho mọi mã pháp lý khi Hỏi-1 chưa có nhãn |
| P0 | design | Dòng d-4 chọn luật xác định thay model cho view với căn cứ mục-tiêu chỉ liên quan, trái ô cơ hội đã ký | Mạnh không thấy view đổi từ model sang regex; phủ view thật có thể dưới 20% | Thành câu chỉ-người kèm số phủ ước lượng | human-gate1: Hỏi-3 (sổ dòng mới supersedes d-4, design §5 kèm số phủ 33%/46%/22,5%) |
| P0 | design | Dòng d-9 bỏ design-pass với căn cứ một-lối nhưng lối dựng bản bấm được còn sống | Gate 1 duyệt UI bằng chữ; lỗi bố cục 390 px lộ ở S4, thêm vòng | Thành câu chỉ-người; nếu bỏ thì E8 viết trước tiêu chí bố cục | human-gate1: Hỏi-4 (sổ dòng mới supersedes d-9); fixed phần đo: AC-8/E8 thêm thanh lọc ≤ 3 dòng ở 390 px và chữ ô không cắt |
| P1 | evals | E9 không assert ngưỡng CHẾT 20% cho hướng và view, không đối chiếu hàm đếm phủ thật của deals.ts trên dữ liệu thật | View luật chỉ phủ 12% mà E9 vẫn exit 0; đếm phủ sai phạm vi trên dữ liệu thật không ai bắt | Mỗi trường một dòng ≥ 20%; ca số phủ bộ lọc thật lệch 0 | fixed: AC-9 + E9 thêm bốn trường × (S06 căn hộ bán, S03 bán) ≥ 20% (dưới là thoát 1) và ca tests/deals-dac-diem-that.test.tsx gọi hàm đếm phủ của deals.ts trên DB của lượt |
