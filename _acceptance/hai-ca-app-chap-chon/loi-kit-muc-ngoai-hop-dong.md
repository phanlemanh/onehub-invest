# Lỗi kit: bước tổng hợp viết câu dẫn vào mục phải để rỗng, nên cửa máy thông đóng

Ghi ngày 2026-12-24 từ lượt chấm 2, để giám sát gom gửi kit. Kit feature-loop 3.10.0 và acceptance-gate 3.10.0.

1. Chấm một hồ sơ T2 ra PASS mà có mục ngoài hợp đồng, rồi chạy `dinh-tuyen-may.cjs --write`: cả tám mục được định tuyến, không mục nào chờ người.
2. Tác tử tổng hợp ghi vào `## Ngoài hợp đồng` của `evidence-report.md` câu: «Còn các mục ngoài hợp đồng chờ người quyết ở Cổng Bằng chứng, ghi trong `review-findings.md`.» Khuôn `evidence-report-template.md` để mục này trống.
3. `khong-can-nguoi.mjs --check --root . --slug hai-ca-app-chap-chon` thoát 2: «chưa đủ: mục «Ngoài hợp đồng» có nội dung». Lượt chấm 1 của cùng hồ sơ để mục này trống.
