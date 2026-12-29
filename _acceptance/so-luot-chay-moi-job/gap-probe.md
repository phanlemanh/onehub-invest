---
slug: so-luot-chay-moi-job
at: 2026-12-22T21:07:47Z
verdict: findings
p0: 2
p1: 3
p2: 0
---
## Findings
| Sev | Artifact | Thiếu gì | Kịch bản fail | Thước đo | Xử lý |
|---|---|---|---|---|---|
| P0 | contract, evals, design | AC-4 và E4 nói ngược nhau về lượt cloud-sync một bước; không có dạng đang chạy | Bộ nạp chạy giữa lượt thì sổ báo ok rồi rút lại; lượt chết bị coi là tốt | Ghi đủ thứ tự bước; ghim trạng thái sau từng dòng | fixed: ghi thứ tự 11 bước, dạng một bước là sync-cloud chứ không phải bước đầu; dạng ngắn là open tới khi có lượt mới hơn hoặc quá hai giờ; trục B thêm dạng đang chạy; E4 ghim từng dòng; hai khe còn lại khai ở Notes |
| P0 | contract, opportunity | Ngưỡng 100% lượt trong 7 ngày bị thu hẹp mà không nói đủ | Người duyệt thấy --kiem 100% và tưởng đạt ngưỡng cho cả máy | Đếm lượt 7 ngày, số lượt không rõ ngày; nói rõ chỗ hẹp | fixed: --kiem in hai số ấy (AC-2, E2); Đường đo nói rõ 6 trong 25 lịch và 7 ngày đủ số từ 29/12. Timebox của ô vẫn trống, là chữ của ô đã duyệt nên không sửa |
| P1 | evals, design | Không phép đo nào soát trạng thái lượt trên log thật; tác vụ lồng, cắt giữa lượt, chuỗi cũ | Lượt tốt thành incomplete, lượt cụt thành ok mà mọi phép đo vẫn xanh | Khoá gom rõ ràng; so với bộ đếm riêng | fixed: gom theo lịch và tên; dãy bước nối từ sổ; chuỗi cũ chỉ trước lần đầu bước mới xuất hiện; E3 thêm tác vụ lồng; E6 so với bộ đếm viết riêng, cắt giữa lượt, thay tệp |
| P1 | evals, contract | E8 và AC-7 ghim hai chuỗi khác nhau; diff đỏ oan khi gộp main | HT82 gộp trước rồi nhánh kéo main thì E8 đỏ dù vòng không chạm | Bỏ commit gộp và commit từ main | fixed: một chuỗi chung ở ba tệp; E8 đọc từng commit của vòng, có đối chứng gộp main |
| P1 | contract, evals, ledger | Tệp lùi hết dùng được ngay sau lượt nạp đầu; không đo lệch bản mã và lược đồ | Áp xong thấy view sai mà không lùi được | Diễn tập lùi với đủ sáu lịch; thử hai cặp lệch bản | fixed: lùi không xoá dòng, chạy được khi sổ có đủ sáu lịch; E1 chạy mã cũ sau khi lùi và mã mới trên lược đồ 178; E9 chạy nguyên văn lệnh trong hồ sơ áp |
