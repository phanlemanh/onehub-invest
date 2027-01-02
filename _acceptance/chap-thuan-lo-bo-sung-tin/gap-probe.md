---
slug: chap-thuan-lo-bo-sung-tin
at: 2026-12-30T02:07:32Z
verdict: findings
p0: 5
p1: 14
p2: 3
---

Một lượt, tác tử ngữ cảnh sạch, đọc hồ sơ và đối chiếu với mã; không chạy test, không chạm DB. Lượt hai (30/12) soát lại các sửa ấy bằng tác tử khác: 6 đã bịt, 5 bịt một phần, 1 chưa, và thêm 10 phát hiện ở bảng dưới. Các sửa sau lượt hai chưa được soát lại.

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
| P0 | decisions dòng 2 | Ngưỡng nói 90,8% chỉ đúng khi người soát không sót lỗi nào | Lô sai 2 dòng, bắt 5/7 vẫn qua mà độ đúng tối thiểu chỉ 89,3% | Bảng ngưỡng ghép dòng sai với số bắt được | fixed: sai 2 dòng thì phải bắt từ 6/7; E5 đo từng ô của bảng |
| P0 | decisions dòng 1 | Bản sửa bỏ mất câu «số WC chờ sửa lời nhắc»; không nói các mức lên nấc chưa đủ | Mạnh ký mà không biết đang thay điều đã chốt 24/11 | Đọc câu hỏi 1 | human-gate1: câu hỏi 1 nêu cả hai điều |
| P1 | contract AC-4, AC-5 | Soát lại giữ mẫu cũ thì dòng mới chính là thẻ cài | So hai danh sách là đánh trúng cả 7 | So vòng một với vòng hai | fixed: vòng hai dùng mẫu mới, tối đa một vòng; E4 thêm phép so |
| P1 | ap-may-thu; design mục 5 | NB9 đóng 47 dòng là nguồn thẻ cài của lô phòng ngủ | Lô 8 dòng không có thẻ cài | Ca không có nguồn | fixed: đọc và nạp trước, NB9 chạy sau; không có nguồn thì lô không mở; E4 thêm ca |
| P1 | evals E11 | Các bước không thi công được: không đánh thẻ cài thì không tới Chấp thuận, thiếu lô cho từng ca | Vòng chấm kẹt hay người chấm tự sửa bước | Mỗi kịch bản một lô | fixed: năm lô 100 và một lô 8, danh sách thẻ cài đọc từ DB của lượt |
| P1 | AC-1; evals E1 | Phép đếm trên bài «không nêu» không có ca kiểm; hai ngưỡng chỏi nhau | Bộ đếm sai làm lô số WC mở nhầm | Ca gieo 40 bài | fixed: vế mới ở AC-1, một ngưỡng 1 trên 12, E1 và E2 thêm ca |
| P1 | AC-10; evals E10 | Thiếu ba đường đọc và đường lưu trang | Vai Xem đọc được chữ bài | Lặp theo tệp route thật | fixed: thiết kế liệt đủ tám đường; E10 liệt từ thư mục |
| P1 | contract Đường đo; evals E7 | «Xuống 0» trái AC-6; so thẻ với đề xuất; thẻ chưa đóng không được đếm | Làm đúng mà thước báo chưa xong | Lô có thẻ hai ô | fixed: đo bằng đề xuất, còn đúng dòng sai và dòng bỏ qua; E7 gieo thẻ hai ô |
| P2 | ap-may-thu; decisions dòng 7 | Ước lấy từ 30 thẻ cũ nhất; giá đọc lại lệch | Cỡ lô thật ngoài khoảng ước | Đếm lại hôm áp | fixed: ghi rõ không phải mẫu ngẫu nhiên; sửa giá đọc lại |
| P2 | AC-8, AC-2 | Rút lô có thể xoá số của căn mà tin khác còn mang; đối soát đêm làm mất lịch sử đánh sai | Dòng người đã nói sai quay lại lô | Ca tin sống khác, ca gộp mã | fixed: giữ số khi tin sống khác còn mang; khớp lịch sử theo bài, ô, giá trị; E2, E8 thêm ca |
