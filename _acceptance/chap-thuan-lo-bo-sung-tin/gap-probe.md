---
slug: chap-thuan-lo-bo-sung-tin
at: 2026-12-30T02:07:32Z
verdict: findings
p0: 3
p1: 8
p2: 1
---

Một lượt, tác tử ngữ cảnh sạch, đọc hồ sơ và đối chiếu với mã; không chạy test, không chạm DB. Các sửa sau lượt này chưa được soát lại.

## Findings

| Sev | Artifact | Thiếu gì | Kịch bản fail | Thước đo | Xử lý |
|---|---|---|---|---|---|
| P0 | contract AC-4, AC-5; evals E5 | Số thẻ cài bắt được chỉ để hiện, không chặn | Bấm xong ba trang không đánh dòng nào: bắt 0/7 mà lô vẫn đạt, 75 giá trị mang bậc người xác nhận | Ca 0/7 bị từ chối | fixed: AC-5 đòi bắt ít nhất 70%, thiếu thì soát lại; E5 thêm ca 0/7 và 4/7 |
| P0 | contract AC-2, AC-6, AC-8 | Dòng người đã đánh sai, và lô đã rút, đủ điều kiện vào lô kế | Lô kế ghi đúng dòng người đã nói sai, vì nó rơi ngoài mẫu | Ma trận lịch sử đề xuất | fixed: AC-2 loại cả hai; E2 thêm chiều lịch sử |
| P0 | decisions dòng 1 | Không nêu câu của mục 63 «số WC chờ sửa lời nhắc» | Mạnh ký lên nấc 2 cho số WC mà không thấy 36 bài model điền sai | Đo trên 36 bài ấy | human-gate1: câu hỏi 1 nêu câu ấy; lô số WC chỉ mở khi số đo đạt |
| P1 | contract AC-6; evals E6 | Lúc chấp thuận không xét lại điều kiện vào lô | Bài sửa từ 1 WC thành 2 WC sau khi nạp mà vẫn ghi 1 | Ca bài đổi chữ, ca đề xuất khác chen vào | fixed: xét lại trọn điều kiện trong giao dịch; E6 thêm hai ca |
| P1 | design mục 3 | Hàm ghi có sẵn không kiểm ô trống, để lại phát biểu của đề xuất không thắng | Hai tin chung bài khác giá trị: rút lô xong tin nhận số khác thay vì trống | Đếm phát biểu còn sống | fixed: hàm bọc khoá tin chung bài và rút phát biểu thừa; nhóm khác giá trị ra ngoài lô |
| P1 | design mục 3; contract AC-8 | Rút lô không xoá tên người quyết cũ trên đề xuất | Lần sau dòng ngoài mẫu mang bậc người | So trọn dòng đề xuất | fixed: trả về ảnh chụp; E8 so trọn dòng |
| P1 | contract AC-8 | Hàm hoàn tác xoá cả số căn vốn có từ tin khác | Căn đang có 2 WC, rút lô xong thành trống | Ca căn có sẵn giá trị | fixed: chụp ô của căn; E8 chạy trên hai thân hàm |
| P1 | design mục 4 | Đối soát đêm xoá và chuyển đề xuất | Khoá ngoại cứng làm vỡ lượt nạp đêm | Chạy đối soát giữa chấp thuận và rút | fixed: không khoá ngoại cứng, lưu tin, ô, giá trị trên dòng lô; E8 thêm ca |
| P1 | contract AC-1; evals E1 | Tệp chấm bóng không có băm chữ bài và không ghi lời đọc lỗi | Người quyết ô khác trên thẻ thì đề xuất bị loại oan | Tệp vào do chính lượt chấm sinh | fixed: NB1 ghi thêm băm chữ bài; bỏ vế lời đọc lỗi; E1 dùng tệp sinh thật |
| P1 | contract AC-3, AC-4; evals E4 | Thẻ cài tự lộ qua thẻ gốc, câu căn cứ, câu trích lặp; thiếu loại «trích thiếu» | Người soát mở thẻ là biết dòng cài | So nội dung bài gốc và căn cứ | fixed: bài gốc không hiện giá trị, căn cứ đổi theo số cài, không cài trên bản sao; human-gate1: câu hỏi 3 cho loại «trích thiếu» |
| P1 | contract AC-3, AC-5 | Không có chỗ lưu dấu Sai và trang đã soát | Tải lại trang trên điện thoại là soát lại từ đầu | Mở phiên mới còn đủ dấu | fixed: lưu theo trang ở máy chủ; E3 và E5 thêm ca |
| P2 | contract AC-6, AC-7; evals E7 | Hạng mục thẻ theo ảnh chụp cũ; AC-7 và E7 lệch lời về «Đã quyết hôm nay» | Thẻ chỉ còn đối chiếu kẹt ở Bổ sung tin | Kiểm hạng mục sau chấp thuận | fixed: dựng lại phần tóm của thẻ; AC-7 chốt chỉ cộng thẻ có dòng đã soát |
