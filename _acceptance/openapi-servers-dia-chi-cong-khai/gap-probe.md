---
slug: openapi-servers-dia-chi-cong-khai
at: 2026-12-12T00:51:48Z
verdict: findings
p0: 3
p1: 2
p2: 0
---

## Findings

| Sev | Artifact | Thiếu gì | Kịch bản fail | Thước đo | Xử lý |
|---|---|---|---|---|---|
| P0 | design | Dòng sổ chọn bộ kiểm OAS 3.1 ghi một lối mà lối ajv cùng schema chính thức vẫn sống | Cổng Phạm vi duyệt một gói mới vào package-lock của data-api (repo public) mà không thấy lựa chọn | Đưa các lối có giá, hoặc nêu ràng buộc làm chết lối còn lại | fixed: dòng sổ mới thay d-5, nguồn chỉ-người, lên thẻ thành Hỏi-3 với lối ajv cùng tệp schema chép vào kho |
| P0 | design | Dòng sổ bỏ đường nền chỉ chặn Mac mini, lối chạy trên M5 còn sống | Suite data-api đỏ sẵn trên main lộ ra ở lượt chấm, tính nhầm cho vòng này | Thêm lối M5 kèm giá, hoặc đưa số nền lên thẻ | fixed: dòng sổ mới thay d-7 — nền data-api lấy từ CI main: job data-api của ci-test tại 7fd8fd3ff (run 48907819761) xanh; ba suite của đường nền không chạm data-api |
| P0 | design | Câu trích của dòng mở vòng thẳng là phát hiện đi kèm, không quyết việc làm PB27 | Vòng chạy không có căn cứ nếu mục 76 không liệt PB27 | Trích câu mục 76 liệt PB27 vào đợt | fixed: dòng sổ mới thay d-2, trích nguyên văn dòng «Hàng (đợt cong-nha-phat-trien-1212 …): PB27 …» của ROADMAP §3 mục 76 |
| P1 | evals | E1, E2 chỉ đo hàm thuần; app thật có truyền process.env lúc phục vụ không thì không ô nào đo | app.ts dựng tài liệu một lần lúc nạp module, Vercel vẫn in localhost mà E1, E2 xanh | Thêm ô qua app.request với môi trường đặt trước, kèm chiều đỏ | fixed: E1 thêm ô app thật PUBLIC_URL=https://vnre.io production; E2 thêm ô app thật PUBLIC_URL trống production và chiều đỏ «PB27 app không truyền env» |
| P1 | evals | E3 quét bốn tệp liệt sẵn, một mẫu nháy kép, so theo tệp | Tệp route khác hay cách đọc khác lọt, trang Tra cứu thiếu tham số | Quét glob mọi tệp route, nhiều kiểu nháy, queries(, query() không đối số đỏ, ghép theo handler | fixed: E3 quét glob data-api/src/routes/*.ts, ba kiểu nháy, queries(, query() không đối số đỏ, ghép theo tiền tố mount + đường con; chiều đỏ cấy vào coverage.ts |
