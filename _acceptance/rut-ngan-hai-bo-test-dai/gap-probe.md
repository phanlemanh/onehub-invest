---
slug: rut-ngan-hai-bo-test-dai
at: 2026-12-23T22:56:07Z
verdict: findings
p0: 2
p1: 9
p2: 5
---

# Phản biện context sạch — HT83 rút ngắn hai bộ test dài

Một tác tử tươi đọc đúng sáu tệp (thiết kế, hợp đồng, evals, sổ, bài học hồ sơ trước, ô cơ hội), không đọc mã.

## Findings

| Sev | Artifact | Thiếu gì | Kịch bản fail | Thước đo | Xử lý |
|---|---|---|---|---|---|
| P0 | evals | Danh sách tệp ghim băm thiếu bộ nạp và các tệp bị cấy hỏng | Bộ đọc phường đổi sau lượt đo mà bằng chứng vẫn được coi là mới | Đổi một byte ở tệp trong danh sách thì phép đo đỏ | fixed: `paths` thêm bốn bộ nạp và chấm giá, mọi tệp bị cấy, tệp ma trận; mỗi eval có ô đổi một byte. Tệp khác mà bộ nạp gọi tới và SQL trong DB không ghim, ghi thành giới hạn ở Notes |
| P0 | design, evals E7 | Giờ cắt đặt cho từng câu lệnh, không cho cả ca | Câu treo khởi muộn bị cắt muộn 5 phút; ca treo bằng nghìn câu ngắn không bao giờ bị cắt | Ba dạng treo, đủ sáu ca | fixed: dùng hạn của cả giao dịch; E7 có ba dạng treo, kiểm khoá nhả và bài mồi không còn |
| P1 | sổ, contract | Câu hỏi cho Mạnh nói thiếu phần mất | Người duyệt tưởng mọi lỗi cũ đều còn bị bắt | Kê đủ các điều mất ở câu hỏi và Notes | fixed: câu hỏi nói mười một bản hỏng do máy chọn; Notes kê ba điều mất, có xác suất bắt của lưới 5.000 tin |
| P1 | evals E3 | Đo cỡ tập, không đo số bài thật sự đọc | Câu đọc ghi cứng public thì ca đọc cả kho mà vẫn xanh | Bộ đếm dòng đọc của DB ở bảng thật | fixed: E3 đòi 0 dòng đọc ở bảng thật sau khi dựng tập, có ô đỏ gắn public |
| P1 | evals E3 | Hai cách đếm cùng dựa một câu SQL | Bài mà bộ nhận dấu nhận còn SQL bỏ sót nằm ngoài tập | So tập mã bài trên cả kho | fixed: E3 so tập mã bài giữa hai cách trên cả kho |
| P1 | design, evals E1 | Tập S06 chọn theo khu vực đang ở, bộ nạp khớp theo tên phường ở nguồn | Tin khác khu vực vẫn rơi vào mồi mà không có trong tập | Mở lọc nạp cả kho S06, đếm tin rơi vào mồi ngoài tập | fixed: đo thật trên cả kho, 1.043 tin S06 rơi vào mồi và 0 tin ngoài tập; E1 giữ phép đo ấy |
| P1 | design, evals | Câu gộp cho nghỉ tin không có phép đo tương đương | Ca chạy trên trạng thái không bao giờ có thật | So băm sau hai cách cho nghỉ | fixed: đo thật từng cột, lộ ra câu gộp ghi sai lý do nghỉ và đã sửa; nay chỉ khác mã phát biểu của 14 tin và 811 thẻ chờ duyệt; E3 giữ phép so |
| P1 | evals E4 | Không ghim số ô; câu báo có số đếm nên không bằng nhau | Thiếu một hàng mà phép đo vẫn xanh, hoặc mã đúng mà đỏ | Ma trận viết trước, 16 ô, bốn phép chuẩn hoá | fixed: `rang/ma-tran.json` viết trước cổng; E4 đòi đúng 16 ô đỏ ở mỗi bản |
| P1 | evals E5 | Chỉ xét chữ còn đó, bảng câu thay để ngỏ | Câu kiểm còn nguyên chữ nhưng không chạy | Đếm câu kiểm thực chạy từng ca | fixed: 0 ngoại lệ, đếm câu kiểm chạy thật, bản mới không ít hơn bản cũ |
| P1 | evals E1 | Hai vế của AC-1 không được đo | Chiều thường dùng tập nhỏ cho S03 mà vẫn xanh | Đếm lần gọi bộ nạp, số bài S03 và S05 | fixed: E1 đếm lần gọi và số bài; tập tin mồi ở chiều mở lọc so với bản cũ chạy cùng bản chép DB |
| P1 | contract, sổ | Năm giờ một khe thấp hơn việc phải làm | Lượt đo tràn hoặc bị bớt ô | Bảng giờ từng phần | fixed: bảng giờ ở design §9, sáu giờ, sửa ở cả ba chỗ |
| P2 | contract, design, sổ | Số ca chạm DB của tệp KDM có ba giá trị | Một ca không ai xét | Kê tên từng ca | fixed: bốn ca, kê tên |
| P2 | design | Số lệch gốc, AC-9 chưa có số bản thử | Người duyệt tưởng cả sáu ca đã thử | Chạy lại bản thử AC-9 | fixed: AC-9 đã thử, 17 giây; số 43% sửa thành 47% |
| P2 | evals E3 | Bộ đếm không thấy TRUNCATE, thiếu ô đỏ | Mã xoá sạch bảng thật mà ca xanh | Ba ô thêm, xoá, TRUNCATE | fixed: so thêm số dòng của bảng; E3 có ba ô đỏ |
| P2 | evals E8 | Che số đếm khi so đầu ra | Lệnh cũ nạp tập nhỏ mà hai đầu ra vẫn giống | Chỉ che số giây | fixed: giữ mọi số đếm, có ô đỏ nạp tập nhỏ |
| P2 | opportunity, contract | Timebox không có đường đo | Không ai biết khi nào dừng | Giờ bắt đầu và ai xét | fixed: Đường đo ghi tính từ giờ duyệt, giám sát xét |
