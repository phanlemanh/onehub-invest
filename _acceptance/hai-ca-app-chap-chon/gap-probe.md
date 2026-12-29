---
slug: hai-ca-app-chap-chon
at: 2026-12-23T19:58:00Z
verdict: findings
p0: 0
p1: 4
p2: 1
---

Một lượt, tác tử context sạch, chỉ đọc hồ sơ và bài học từ hồ sơ trước. Mã tiêu chí và eval trong bảng là bản lúc soát (năm
tiêu chí, bảy eval); sau đó giám sát giới hạn còn ba tiêu chí và thêm vế «mã sản phẩm hỏng vẫn đỏ». Các sửa sau lượt này chưa được soát lại.

## Findings

| Sev | Artifact | Thiếu gì | Kịch bản fail | Thước đo | Xử lý |
|---|---|---|---|---|---|
| P1 | evals E2 | AC-2 hứa nguyên ngưỡng đã ký mà E2 chỉ chạy chính tệp đang sửa | Sàn 1000 tệp bị hạ còn 1, E2 vẫn xanh | So thân ca với bản trước vòng, có bản làm hỏng | fixed: rang/than-ca.mjs so thân ca, bắt 5/5 bản làm hỏng |
| P1 | evals E1 | E1 đo hàm chung, không đo việc TA-AC-3 dùng hàm ấy | TA-AC-3 quay lại đợi exit, E1 và E2 vẫn xanh, CI lại đỏ | Đổi riêng chỗ gọi trong TA-AC-3 thì phải đỏ | fixed: hai bản làm hỏng của than-ca.mjs đổi đúng chỗ gọi và mặc định của hàm |
| P1 | evals E7 | Phép đo phạm vi chỉ đúng trước khi gộp; paths không có vùng mã sản phẩm | Sau gộp diff rỗng, hồ sơ không ghim lại được | Soát theo commit của vòng khi đã gộp | fixed: pham-vi.sh có hai nhánh trước và sau gộp; phần paths không đổi vì E7 chỉ soát commit của chính vòng này, commit của việc khác không làm AC-5 sai |
| P1 | contract, sổ dòng 2 | Máy quyết ngược lời giao về việc ghim lại qv-ac-9-khong-chap-chon mà chưa có câu trả lời | Phạm vi chốt sai, phải mở lại cổng | Sổ có dòng dẫn lời giám sát | fixed: giám sát phán 24/12 bỏ việc ghim lại; lời phán ở sổ quyết định, lý do ở Out of scope |
| P2 | evals E3, E4 | Chưa nói làm gì khi lượt đo vắt qua nửa đêm thật | Lượt chấm đêm đỏ oan vì đúng loại lỗi này | Ngày đổi thì chạy lại lượt đó, có tự kiểm | fixed: nua-dem.mjs chạy lại lượt đo khi ngày đổi, tự kiểm ở đầu lệnh |
