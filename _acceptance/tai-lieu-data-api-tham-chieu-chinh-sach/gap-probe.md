---
slug: tai-lieu-data-api-tham-chieu-chinh-sach
at: 2026-12-12T12:28:00Z
verdict: findings
p0: 1
p1: 4
p2: 0
---

## Findings

| Sev | Artifact | Thiếu gì | Kịch bản fail | Thước đo | Xử lý |
|---|---|---|---|---|---|
| P0 | contract (sổ d-20261212T121447Z-9) | Đổi bộ quét tên nguồn đã ký của PB29 ghi là máy tự quyết, trong khi đổi phép đo đã ký cần người duyệt và lối truyền tường minh danh sách trang vẫn sống | Mạnh ký Cổng Phạm vi mà không thấy một phép đo tầng A đã ký bị sửa; trang được phục vụ ngoài TRANG_DOCS thoát bộ quét | Dòng sổ chỉ-người mới lên thẻ thành Hỏi-4; AC-1 buộc tập trang đang phục vụ bằng TRANG_DOCS | fixed: dòng sổ mới supersedes d-…-9 (Hỏi-4); AC-1, E1 thêm vế «tập trang 200 bằng TRANG_DOCS» |
| P1 | contract, evals (AC-5, E5) | Quan hệ hai chiều xanh cả khi PB28 chưa vào main; không vế dương, không chặn chấm sớm | PB28 trễ, lượt chấm xanh, ngưỡng «trỏ /v1/me» chưa đạt mà vẫn ký | Tiền điều kiện /v1/me có trong /openapi.json, đỏ «PB30 chấm trước PB28»; ca dương trên trang | fixed: AC-5 và E5 thêm tiền điều kiện và vế dương |
| P1 | evals (E3), design | Chưa nói cách lấy mã HTTP từ code; bộ rút chỉ khớp nháy kép; đối chứng ≥ 18 không bắt mã thứ 19 | Mã phát bằng nháy đơn hay qua hằng lọt khỏi trang; HTTP sai khớp bảng tay cùng sai | Cặp (code, HTTP) rút từ cùng lời phát, ba loại nháy, giải hằng, không bảng tay; chiều đỏ nháy đơn | fixed: E3 viết lại theo thước đo đề xuất |
| P1 | evals (E7) | So trang với hằng chép tay trong mã (fixture tự dựng đúng khuôn bên đọc); AC-7 thiếu đoạn Nguồn dữ liệu | Sửa một chữ cam kết pháp lý ở cả hằng lẫn trang, E7 vẫn xanh | Đọc câu duyệt từ khối trích ở design doc (mang lời Mạnh duyệt), chiều đỏ sửa một chữ | fixed: AC-7, E7 đọc khối trích design doc, đủ năm đoạn |
| P1 | evals (E14), design | Câu hỏi judgment đòi tệp ngoài inputs; nhật ký thay đổi không eval nào đo | Trang gán sai nghĩa một mã lỗi hay nhật ký kể thay đổi không có, người chấm PASS theo suy đoán | Thêm tệp phát mã lỗi vào inputs, câu hỏi từng mục kèm trích tệp:dòng; mục nhật ký trỏ commit có thật | fixed: E14 thêm mười hai inputs và tách mục; AC-6, E6 đòi commit có thật cùng ngày |
