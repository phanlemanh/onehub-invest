---
slug: ci-chay-test-data-api
at: 2026-12-05T07:19:30Z
verdict: findings
p0: 3
p1: 1
p2: 1
---

## Findings

| Sev | Artifact | Thiếu gì | Kịch bản fail | Thước đo | Xử lý |
|---|---|---|---|---|---|
| P0 | contract | Đường nền lấy CI xanh của main thay lượt chạy 49 ca, trong khi CI main không chạy ca data-api nào; căn cứ trích cắt mất vế «chạy khi giám sát trỏ dãy» | Ca đỏ sẵn trên main làm E1, E3, E6 đỏ ở S4 và bị tính cho vòng, hoặc lặng lẽ vào ci-bo-qua.json | Chạy lệnh E1 trên cây main trước S3, ghi pass, fail, skip | fixed: dòng sổ mới thay d-7 (chạy E1 trên main 0750adebc dưới s4 hoặc soát M5, ghi duong-nen.md), Notes của contract sửa theo |
| P0 | design | Lựa chọn «mở rộng job cũ thay job thứ sáu» ghi máy quyết, trích luật trong script sửa được; lời giao GS đọc được hai cách | Người ký tưởng GS đã chốt mở rộng job cũ trong khi GS muốn job test tách riêng | Hỏi GS một câu | human-gate1: dòng sổ chỉ-người thay d-3, gửi GS (khuyến mở rộng job cũ); d-10 đổi căn cứ sang một-lối |
| P0 | design | Căn cứ một-lối của chế độ --cay-test không đứng: đổi ô CAY hay thêm hàng CAY vẫn sống | Người ký không thấy đánh đổi giữa ba lối chứng chiều đỏ | Liệt đủ ba lối kèm giá | human-gate1: dòng sổ chỉ-người thay d-5, gửi GS (khuyến --cay-test) |
| P1 | contract | 49 ca đo bằng ℹ tests gồm cả ca bỏ qua; số mục bỏ qua không có trần | N ca vào ci-bo-qua.json, AC-3 và AC-6 vẫn xanh, thực chạy 49 − N | Đọc ℹ pass, ℹ skipped; khác 0 thì in tên và để GS phán | fixed: AC-1, AC-3, AC-6 và E1, E3, E6 đòi ℹ pass theo công thức, in tên ca bỏ qua, mục khác 0 trình GS |
| P2 | evals | E1 đòi reporter spec in đủ 11 tệp — spec không in đường tệp | Người chấm không tìm thấy 11 tên tệp, chấm FAIL hay đoán | Đếm glob ls data-api/test/*.test.ts | fixed: E1 đếm glob 11 tệp + script dùng glob, kèm ℹ tests, ℹ pass |
