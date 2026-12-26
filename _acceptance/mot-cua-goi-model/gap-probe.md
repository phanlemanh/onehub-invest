---
slug: mot-cua-goi-model
at: 2026-12-20T16:52:00Z
verdict: findings
p0: 1
p1: 2
p2: 2
---

## Findings

| Sev | Artifact | Thiếu gì | Kịch bản fail | Thước đo | Xử lý |
|---|---|---|---|---|---|
| P0 | contract | Dòng sổ «không sửa hồ sơ đã ký» ghi máy tự quyết, trong khi đổi lời tiêu chí đã ký là điểm phải hỏi | Ba hồ sơ đã ký mang lời hứa lệch mã; lần ghim lại kế đỏ mà không ai từng duyệt | Câu hỏi lên người quyết, kèm bảng eval bị ảnh hưởng | fixed: hỏi giám sát (yêu cầu P5-3, duyệt lối khuyên kèm ba điều kiện); dòng sổ thay bằng căn cứ quyết của giám sát; contract thêm mục «Hạn chế đã biết» liệt năm eval (hồ sơ, mã, lý do); dòng revisit cho hàng dọn superseded_by |
| P1 | evals | E10 bench đo bất đẳng thức, không sàn số lời thành công; E8 chỉ cửa giả viết tay | Bench đọc sai khuôn cửa thật, 10 lời ra null, E10 vẫn đạt; cửa bỏ ghi sổ lời lỗi vẫn đạt | Số dòng sổ bằng đúng số lời gửi; sàn 8/10 object; ca nối cửa thật + máy chủ giả | fixed: E10 đòi không dừng giữa chừng, dòng ai_calls = số lời gửi, lỗi llm ≤ 2; bench-cua thêm ca nối vòng với cua-dong thật và máy chủ Anthropic giả (3 lời, 3 dòng ai_calls thật); bench đếm đầu ra cửa báo hỏng là lời lỗi |
| P1 | evals | Trần cộng dồn không đo khi lời gửi song song | Ba lời song song cùng qua phép kiểm lúc chi còn 0, tổng chi vượt trần | Ca song song: trần 0,008 USD, ba lời cùng lúc → một lời gửi | fixed: cửa giữ chỗ ước tối đa cho lời đang bay; ca BT9-E3 song song (đối chứng dương trần 1 USD gửi đủ ba) |
| P2 | contract | Trần từng việc và việc giữ nhánh llm không có dòng sổ; hai trần lượt so lệch nhau | Lát lớn chạm het-tran giữa chừng, người ký không thấy trần chọn vì sao; lượt so theo hai trần khác nhau | Dòng sổ cho trần và cho nhánh llm; một trần lượt so | fixed: dòng sổ trần 1 USD / 0,2 USD (bản main không trần, số đo lát ≈ 0,08 USD) và dòng giữ nhánh llm; contract thống nhất trần cửa lượt so 0,05 USD mỗi tệp, so-truoc-sau truyền --tran-usd 0.05 cho bench |
| P2 | evals | E9 khẳng định âm không đối chứng dương cho bộ quét chữ; danh sách cấm không ở eval | Danh sách cấm rỗng hay quét nhầm tệp vẫn «đạt» | Danh sách cấm trong expected; cấy chữ cấm phải bị bắt | fixed: expected E9 ghi danh sách cấm; rao.mjs --doi-chung cấy dòng mã mang chữ cấm vào bản trong bộ nhớ của từng tệp cửa (phải ra đúng một dòng gọi tên) và cấy trong chú thích (phải không bị bắt) |
