---
slug: khuon-tra-loi-cong-anh
at: 2026-12-16T08:14:18Z
verdict: findings
p0: 2
p1: 2
p2: 1
---

## Findings

| Sev | Artifact | Thiếu gì | Kịch bản fail | Thước đo | Xử lý |
|---|---|---|---|---|---|
| P0 | design | Dòng sổ bộ bóc JSON ghi nguồn mục tiêu nhưng câu trích không quyết luật «nhiều object thì lấy object đầu»; luật này chạm việc đưa ảnh ra người dùng thật [cong-anh-khong-giu-du-lieu#F1] | Model nhắc lại mẫu ảnh sạch rồi mới trả object có cờ true; bộ bóc lấy object đầu, ảnh giấy tờ ra cong_khai | Ô «mẫu sạch rồi object cờ true» ra loi_model, ghim thông điệp | fixed: bộ bóc gom mọi object, từ hai trở lên → null (đóng khi lỗi, căn cứ trích anh-cong-khai.mjs); dòng mới thay d-…-5; ô thêm vào AC-4, E4, E6 |
| P0 | design | Trần 1024 ghi một lối nhưng các lối 512, 4096 còn sống và quyết giá; hai lối so trên hai cơ sở khác nhau | Gateway không tắt hẳn suy nghĩ, lời trả chạm 1024, lượt 3b tốn khoảng 7 USD vượt trần 3 USD không ai duyệt | Bảng giá cùng đơn giá; ngưỡng giá ở Đường đo | human-gate1: thành Hỏi-2 (khuyến nghị 1024 + chặn giá 3 USD ở lô thử), bảng 512/1024/4096 trên đơn giá 0,50 USD/1M; Đường đo thêm ngưỡng giá |
| P1 | contract | Đường đo đếm ai_calls loi het_token_ra nhưng chỉ kiểm recordCall giả; ngưỡng «gần 0» không có số | Bộ ghi thật bỏ cột loi, lô thử đếm 0 dòng, ngưỡng tự đạt | Câu SQL đếm theo loi; ngưỡng ≤ 1% | fixed: ngưỡng het_token_ra ≤ 1% số lời gọi kèm câu SQL; bộ ghi thật taoRecordCallDb đã chèn cột loi từ AC1 — ghi rõ vòng không đo lại phía DB |
| P1 | design | Ô AC1 «quote rỗng» đổi mà sổ không có dòng; không có bước ghim lại hồ sơ AC1, AC4 đã ký | Ô bị xoá thay vì đổi mà E6 vẫn xanh; lưới trước-gộp báo hồ sơ cũ | E6 ghim 13 ô và tên ô mới | fixed: dòng sổ mới (căn cứ câu giao của hàng); E6 ghim 13 ô + tên ô; Notes ghi làn ghim lại AC1 + AC4 cùng lượt S4 |
| P2 | contract | AC-5 không nói hoiCong trả gì khi length mà chữ đã có object trọn | Hai số đếm lệch nhau, tỉ lệ loi_model khó đọc | Ô length + object trọn | fixed: length → null (đóng khi lỗi) mọi ca; ô thêm vào AC-5, E5 |
