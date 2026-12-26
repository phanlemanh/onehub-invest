# Review findings: test-hop-dong-hai-phia (lượt 2)

## Trong hợp đồng

Không có.

## Ngoài hợp đồng — người quyết ở Gate 2

Các lỗi dưới đây nằm ngoài phạm vi đã duyệt ở Cổng Phạm vi và CHƯA qua bác bỏ đối kháng — người quyết, máy không sửa và không chấm thứ máy không được sửa.

- **DATA-CONTRACT khai sai trường bắt buộc của kênh số S06, trái bảng máy kiểm và trái câu ngay bên dưới**
  Người dùng thấy gì: Tài liệu giao ước dữ liệu mô tả nhầm kênh số người bán của một nguồn: nói kênh này bắt buộc các thông tin vốn thuộc kênh tin rao. Người làm bộ thu hay bộ nạp đọc theo có thể làm sai.
  Căn cứ: Không làm mất hay lộ dữ liệu và phép kiểm vẫn chạy theo bảng đúng, sửa câu chữ sau rất rẻ, nhưng nên sửa sớm vì đây là tài liệu hai bên cùng dựa vào.
  file: `collector/docs/DATA-CONTRACT.md`
  severity: medium
  Đề xuất: known-limits

- **Hàm git() của lệnh luật chỉ thêm thoát dấu nháy đơn sai, và ghép chuỗi shell thay vì dùng execFileSync như phần còn lại của kho**
  Người dùng thấy gì: Nếu tên nhánh gốc hoặc tên tệp mẫu có dấu nháy đơn, phép kiểm chống sửa khuôn cũ sẽ đọc sai tên và trong trường hợp xấu có thể chạy lệnh ngoài ý muốn trên máy chạy kiểm.
  Căn cứ: Tên như vậy gần như không xuất hiện trong dùng bình thường và không ảnh hưởng dữ liệu người dùng, còn sửa sau thì rẻ.
  file: `collector/contract/luat/chi-them.mjs`
  severity: low
  Đề xuất: known-limits

- **Nhánh miễn payload null không cộng vào mẫu số, lệnh kiểm in «meta theo kind: đạt 2/1»**
  Người dùng thấy gì: Khi bản thu có trang lấy hỏng, dòng tổng kết của lệnh kiểm in tỉ số vô lý, ví dụ đạt 2 trên 1, khiến người vận hành khó tin hoặc hiểu nhầm số bản ghi hỏng.
  Căn cứ: Kết luận đạt hay hỏng không đổi và không mất dữ liệu, chỉ con số hiển thị sai, sửa sau rất rẻ.
  file: `collector/contract/kiem.mjs`
  severity: low
  Đề xuất: known-limits

- **Quỹ căn S09 v16: meta.duong và meta.status sai kiểu nay được kết luận ĐẠT, trái với văn bản hợp đồng**
  Người dùng thấy gì: Với trang quỹ căn của một nguồn, nếu bộ thu ghi sai dạng hai thông tin phụ về đường gọi và mã trả lời, lệnh kiểm vẫn báo đạt, dù tài liệu nói dạng của chúng được giữ.
  Căn cứ: Hai thông tin này chỉ mang tính kỹ thuật và không bắt buộc, không mất hay lộ dữ liệu, nhưng lời hứa trong tài liệu rộng hơn phép kiểm thực tế nên cần ghi rõ.
  file: `collector/contract/kiem.mjs`
  severity: medium
  Đề xuất: known-limits

- **Dòng «meta theo kind: đạt X/Y» đếm sai khi có item payload null: tử số lớn hơn mẫu số, item hỏng không vào mẫu số**
  Người dùng thấy gì: Số bản ghi đạt trên tổng mà lệnh kiểm in ra bị sai khi có trang lấy hỏng, và bản ghi hỏng có thể không được tính vào tổng.
  Căn cứ: Dòng báo lỗi chi tiết và kết luận cuối vẫn đúng nên người vận hành không bị qua mặt, sửa sau rất rẻ.
  file: `collector/contract/kiem.mjs`
  severity: low
  Đề xuất: known-limits

- **Phép đo CI thật (E13) không đối chiếu commit của lượt với mã đang chấm, nên lượt cũ vẫn cho XANH sau khi mã đổi**
  Người dùng thấy gì: Sau này nếu quy trình kiểm tự động hay bộ thu thay đổi, phép nghiệm thu vẫn báo xanh nhờ kết quả chạy thử cũ, nên không còn chứng được gì cho mã mới.
  Căn cứ: Lần nghiệm thu này không bị sai và người dùng không bị ảnh hưởng, rủi ro chỉ nằm ở lần chấm lại về sau.
  file: `_acceptance/test-hop-dong-hai-phia/rang/ci-that.mjs`
  severity: low
  Đề xuất: known-limits

- **Hình 4 (assertion âm-tính-một-mình): E11 «lệnh kiểm và lệnh kiểm kho không in tên lạ» vẫn xanh trên mã che cũ**
  Người dùng thấy gì: Phép thử cho việc hai lệnh kiểm không in tên nguồn lạ vẫn đạt ngay cả với bản cũ chưa che, nên nếu sau này việc che bị hỏng ở hai lệnh này thì có thể không ai phát hiện.
  Căn cứ: Hiện chưa thấy tên nào bị lộ, nhưng đây là lớp bảo vệ tên nguồn trên kho công khai nên người ký nên cân nhắc việc phần này của tiêu chí chưa được chứng thực sự.
  file: `collector/contract/luat/che-ten.test.mjs`
  severity: high
  Đề xuất: known-limits

- **Hình 3 (chỉ xét «chuỗi có mặt»): E13 chứng lượt CI cấy lỗi bộ ghi bằng hai chuỗi có sẵn trong nhật ký xanh**
  Người dùng thấy gì: Phép nghiệm thu cho lượt chạy thử cấy lỗi bộ thu chỉ tìm vài chữ vốn có cả khi chạy tốt, nên một lỗi khác làm đỏ cũng được tính là đã bắt đúng lỗi.
  Căn cứ: Không ảnh hưởng dữ liệu hay người dùng, nhưng bằng chứng cho phần này yếu hơn lời khai nên người ký có thể muốn xem lại lượt chạy thử.
  file: `_acceptance/test-hop-dong-hai-phia/rang/ci-that.mjs`
  severity: medium
  Đề xuất: known-limits

- **Hình 2 (khuôn viết tay, không rút từ bộ ghi): test bên thu tự gõ schemaVersion và coverage của manifest**
  Người dùng thấy gì: Với sáu bộ thu, phép thử tự điền số phiên bản và thống kê lượt thu, nên nếu bộ thu ghi sai hai thứ này thì phép thử vẫn đạt và lỗi chỉ lộ khi chạy thật.
  Căn cứ: Nội dung từng bản ghi vẫn được kiểm thật, không mất dữ liệu vì bản thu thô vẫn được giữ, song người ký nên biết phần số phiên bản chưa được chứng ở sáu bộ này.
  file: `collector/src/test/hop-dong-ben-thu.test.ts`
  severity: medium
  Đề xuất: known-limits

- **Hình 5 (tuyên quét LỚP nhưng chỉ có điểm-case): bộ dò «mọi chỗ tạo bản thu» bỏ sót hai bộ ghi đang có, không báo và không có chiều đỏ**
  Người dùng thấy gì: Phép dò tìm bộ thu chưa có thử nghiệm có thể bỏ sót bộ thu mới viết theo một số kiểu, khiến bộ thu đó chạy mà không ai kiểm bản ghi của nó.
  Căn cứ: Các bộ thu hiện trong phạm vi đều đã được thử, rủi ro chỉ đến khi thêm bộ thu mới và lúc đó người soát vẫn thấy được.
  file: `_acceptance/test-hop-dong-hai-phia/rang/bo-ghi.mjs`
  severity: medium
  Đề xuất: known-limits

- **Hình 6 (đo thứ cố định thay vì cây đang kiểm): E13 đọc bốn mã lượt CI ghi cứng, không đối chiếu commit của lượt với cây**
  Người dùng thấy gì: Phép nghiệm thu đọc lại bốn lượt chạy thử cố định, nên nếu quy trình kiểm tự động bị sửa hỏng sau này thì chạy lại vẫn báo xanh.
  Căn cứ: Người dùng không bị ảnh hưởng và lần chấm này không sai, chỉ cần ghi nhận để lần chấm sau biết phải chạy thử lại.
  file: `_acceptance/test-hop-dong-hai-phia/rang/ci-that.mjs`
  severity: medium
  Đề xuất: known-limits

Cụm ngoài vùng phủ: cluster: n-a (không đo được — không eval nào khai paths, hoặc dưới ngưỡng cụm).
