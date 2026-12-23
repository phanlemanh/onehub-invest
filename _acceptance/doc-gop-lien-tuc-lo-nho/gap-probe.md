---
slug: doc-gop-lien-tuc-lo-nho
at: 2026-12-23T10:52:52Z
verdict: findings
p0: 1
p1: 4
p2: 0
---

## Findings

| Sev | Artifact | Thiếu gì | Kịch bản fail | Thước đo | Xử lý |
|---|---|---|---|---|---|
| P0 | design §2, sổ | Đọc trước transform ghi là máy quyết trong khi mọi tin chậm thêm 92–192 giây; lý do của luật JSON hỏng chưa loại lối gọi lại đúng một lần | Người ký không được hỏi việc làm chậm phần lớn tin; lượt nạp vượt 15 phút mà bảng số trên màn không theo dõi | Câu hỏi ở cổng; độ dài lượt nạp trước và sau | human-gate1: thành Hỏi-2; bảng số trên màn thêm hai dòng độ dài lượt nạp, đo 101 lượt thật; dòng JSON hỏng viết lại lý do |
| P1 | contract AC-5, Hỏi trần tiền | Trần 10 USD không đúng khi lượt đêm chi nhiều | Đêm bù 14 USD làm ban ngày không đọc bài nào, tổng ngày vẫn trên 10 USD | E5 thêm ca đêm chi 14 USD | fixed: trần 10 USD chỉ tính bước ban ngày; tổng do trần chung giữ; AC-5, AC-8, E5, E8 sửa theo |
| P1 | contract Đường đo, AC-8, E8 | Hai thước phán khác nhau: ô cơ hội phán bài 07–22h, hợp đồng phán cả ngày; không đo báo hỏng giả; Hỏi-1 chưa nêu đủ hai điều kiện mở lại | Ngày nhiều bài đêm bị coi là trượt; người mở lại mà không biết hai điều kiện chưa đạt | E8 thêm ca 07–22h đạt, cả ngày trượt | fixed: phán trên 07–22h ở mọi chỗ và nói rõ trong Hỏi-4; thêm dòng đường đo báo hỏng giả; Hỏi-1 nêu cả hai điều kiện |
| P1 | design §5, Coverage | Không có trục ảnh đã về đủ lúc đọc chưa | Bài ảnh bị đọc khi thiếu ảnh rồi không được đọc lại | Đo ảnh tới sau khi gói bài đóng | rejected: đo 16–22/12 trên 44.101 ảnh, 0 ảnh tới sau; 111 ảnh tải hỏng thì lượt đêm cũng không có; số ghi vào design và Coverage |
| P1 | evals E5 | Trần chung chỉ đo bằng cửa giả | Lớp thật trả lỗi theo dạng khác mà E5 vẫn xanh | E5 dùng lớp thật và bảng tiền thật của HT87 | fixed: E5 đi qua lớp thật; hợp đồng ghi điều kiện HT87 ở main trước khi chấm và migration 183 áp trước khi bật |
