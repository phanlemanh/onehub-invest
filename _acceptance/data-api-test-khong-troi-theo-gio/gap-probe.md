---
slug: data-api-test-khong-troi-theo-gio
at: 2026-11-30T06:45:00Z
verdict: findings
p0: 2
p1: 3
p2: 0
---

## Findings

| Sev | Artifact | Thiếu gì | Kịch bản fail | Thước đo | Xử lý |
|---|---|---|---|---|---|
| P0 | design | Dòng sổ d-20261130T061855Z-2 dùng nguồn «muc-tieu» cho hai việc: giữ so trọn tập và chọn «không đổi route». Câu trích chỉ quyết việc thứ nhất; lối giờ tham chiếu còn sống. Cùng mẫu [listings-kiem-tham-so-o-bien#F1], [soat-ten-nguon-data-api-moc-doc-lap#F1], [the-luat-s09-theo-mau-bam#F1] | Mạnh tưởng lời trả lại PB20 đã chọn sẵn cách đóng băng nên ký như thủ tục; lựa chọn đóng băng hay giờ tham chiếu chưa ai cân | Dòng sổ mới supersedes -2, tách hai: giữ so trọn tập (trích như cũ) và chọn đóng băng thành chỉ-người hoặc một-lối có lối chết thật; design nêu giá từng lối | fixed: tách thành dòng giữ so trọn tập (muc-tieu) và dòng chọn cách chữa; câu chọn cách chữa là câu cách làm, GS phán 30/11 «chữa ở TEST» (căn cứ trích từ opportunity.md); design §2 nêu giá từng lối |
| P0 | contract | Hai dòng sổ «mot-loi» có lối khác còn sống: -5 bỏ coverage-scan khi trục A có hai giá trị không eval nào đo; -4 cắt việc tìm vì sao ca chậm mà lối chết chỉ là lời giao không trích. Cùng mẫu [s03-loc-gia-thue-sai#F1] | Người duyệt tin hai việc bỏ là bắt buộc trong khi đó là lựa chọn phạm vi máy tự đưa ra; Coverage được ký «đủ» với một trục chỉ trên giấy | Dòng sổ mới supersedes -5, -4; Coverage chỉ ghi liệt trọn khi mỗi giá trị trục A có assert | fixed: -4 thay bằng dòng mới theo GS phán 30/11 «tách HÀNG RIÊNG» (căn cứ trích từ opportunity.md); -5 thay bằng dòng mới sau khi AC-1 đo đủ ba giá trị trục A (đếm + băm) và AC-2 có ô bo-can-duoi |
| P1 | evals | E1 chỉ khẳng định dải còn 0 tin; lời hứa «không đổi tin nào ngoài dải» không có phép đo quan hệ | Bước dời thiếu cận dưới kéo tin cũ vào cửa sổ, hoặc sai dấu đẩy tin ra — dải vẫn 0, mọi eval xanh trên tập tin đã bị đổi | E1 so ba số trước/sau (tin trước mốc, tin trong cửa sổ, băm tin ngoài dải); E2 thêm ô bỏ cận dưới phải đỏ | fixed: AC-1(b) và E1 đo ba số trước/sau, thông điệp ghim «PB20 đóng băng đổi tin ngoài dải»; AC-2 và E2 thêm ô bo-can-duoi |
| P1 | evals | Lời hứa «bước ghi đứng sau khoá DB thử» không có chiều đỏ | Ca đóng băng chạy trước khoá; chạy tệp trên DB oneinvest dùng chung sẽ UPDATE thật last_seen | Ô chạy tệp trên DB tên ngoài mẫu: thoát khác 0, 0 dòng bị dời | fixed: AC-2 và E2 thêm ô khoa-db (DB tạm tên không chứa _suite_ → «PB20 từ chối chạy», 0 ca chạy); design §2 nêu khoá ném lỗi lúc nạp mô-đun, trước khi định nghĩa ca nào |
| P1 | evals | Fixture E2 chỉ đi nhánh bảng hạng; ô moi không khẳng định bước dời chạm tin cấy. Xem [d-20261129T155229Z-13] | Nhánh CG8 đọc last_seen nguồn khác nên vẫn trôi; hoặc tin cấy đã rơi trước lúc dời, ô moi xanh mà bước dời không làm gì | Ô moi assert số tin đã dời ≥ số tin cấy còn trong dải; thêm bộ cấy nhánh CG8 hoặc chứng bằng số ô kẹp chỉ đi nhánh bảng hạng | fixed: ô moi đòi số tin đã dời ≥ 1.100; design §2 chứng hai nhánh cùng đọc t.last_seen của tapGhep dựng từ sale_offers và bản chép có 159.408 dòng offer_price_rank nên PB20-AC-2 chỉ đi nhánh bảng hạng — rejected phần thêm bộ cấy CG8 (một lượt dời trên sale_offers phủ cả hai nhánh) |
