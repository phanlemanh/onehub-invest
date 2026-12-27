# Review findings: test-hop-dong-hai-phia (lượt chấm 3)

## Trong hợp đồng

Không có.

## Ngoài hợp đồng — người quyết ở Gate 2

Các lỗi dưới đây nằm ngoài phạm vi đã duyệt ở Cổng Phạm vi và CHƯA qua bác bỏ đối kháng — người quyết, máy không sửa và không chấm thứ máy không được sửa.

- **DATA-CONTRACT khai sai trường bắt buộc của kênh số người bán S06, trái bảng máy kiểm và trái câu ngay bên dưới**
  Người dùng thấy gì: Tài liệu giao ước dữ liệu mô tả nhầm kênh số người bán, bắt người đọc hiểu rằng kênh này cần các thông tin vốn thuộc kênh tin rao. Người làm bộ thu hay bộ nạp đọc theo có thể làm sai.
  Căn cứ: Chỉ sai chữ trong tài liệu, không mất hay lộ dữ liệu, phép kiểm máy vẫn đúng và sửa sau rất rẻ.
  file: `collector/docs/DATA-CONTRACT.md`
  severity: medium
  Đề xuất: known-limits

- **Quỹ căn S09 phiên bản 16: `meta.duong` và `meta.status` sai kiểu vẫn được lệnh kiểm trả ĐẠT, trái với hợp đồng**
  Người dùng thấy gì: Với trang quỹ căn của một nguồn, nếu bộ thu ghi sai dạng hai thông tin phụ về đường gọi và mã trả lời, phép kiểm vẫn báo đạt dù tài liệu nói dạng của chúng được giữ.
  Căn cứ: Chỉ chạm hai thông tin phụ, không làm mất hay lộ dữ liệu; phép kiểm không nằm trên đường thu hay nạp và siết lại sau được với chi phí thấp.
  file: `collector/contract/kiem.mjs`
  severity: medium
  Đề xuất: known-limits

- **Hàm `git()` của lệnh luật chỉ thêm ghép chuỗi shell và thoát dấu nháy đơn sai**
  Người dùng thấy gì: Nếu tên nhánh gốc hoặc tên tệp mẫu có dấu nháy đơn, phép kiểm chống sửa khuôn cũ sẽ hỏng và trong trường hợp xấu có thể chạy lệnh ngoài ý muốn trên máy chạy kiểm.
  Căn cứ: Chỉ xảy ra với tên đặt bất thường do người trong kho tạo, người dùng sản phẩm không chạm tới, và sửa sau rẻ.
  file: `collector/contract/luat/chi-them.mjs`
  severity: low
  Đề xuất: known-limits

- **Nhánh miễn payload null không cộng vào mẫu số, lệnh kiểm in «meta theo kind: đạt 2/1»**
  Người dùng thấy gì: Khi bản thu có trang lấy hỏng, dòng tổng kết của phép kiểm in tỉ số vô lý như đạt 2 trên 1, khiến người vận hành khó tin hoặc hiểu nhầm số bản ghi hỏng.
  Căn cứ: Chỉ sai con số hiển thị, kết luận cuối vẫn đúng, không ảnh hưởng dữ liệu và sửa sau rất rẻ.
  file: `collector/contract/kiem.mjs`
  severity: low
  Đề xuất: known-limits

- **Quỹ căn S09 v16: meta.duong và meta.status sai kiểu vẫn được kết luận ĐẠT, trái với chú thích «giữ kiểu khi có mặt»**
  Người dùng thấy gì: Trang quỹ căn ghi sai dạng hai thông tin phụ về đường gọi và mã trả lời vẫn được báo đạt, nên lỗi ấy của bộ thu có thể đi qua mà không ai biết.
  Căn cứ: Chỉ chạm thông tin phụ, không mất hay lộ dữ liệu, và siết lại sau được với chi phí thấp.
  file: `collector/contract/kiem.mjs`
  severity: medium
  Đề xuất: known-limits

- **DATA-CONTRACT ghi sai trường bắt buộc của kênh số S06, trái với bảng máy kiểm**
  Người dùng thấy gì: Tài liệu nói kênh số người bán bắt buộc các thông tin của kênh tin rao, nên người viết bộ thu hay bộ nạp theo tài liệu sẽ làm sai khuôn.
  Căn cứ: Chỉ sai chữ trong tài liệu, dữ liệu đang chạy không bị ảnh hưởng và sửa sau rất rẻ.
  file: `collector/docs/DATA-CONTRACT.md`
  severity: medium
  Đề xuất: known-limits

- **Nhánh payload null không tăng demMetaTong: dòng «meta theo kind» in «đạt 2/1», và bản ghi hỏng không vào mẫu số**
  Người dùng thấy gì: Số bản ghi đạt trên tổng mà phép kiểm in ra bị sai khi có trang lấy hỏng, và bản ghi hỏng có thể không được tính vào tổng.
  Căn cứ: Chỉ ảnh hưởng con số người vận hành đọc, kết luận cuối vẫn đúng và sửa sau rẻ.
  file: `collector/contract/kiem.mjs`
  severity: low
  Đề xuất: known-limits

- **Hàm git() của lệnh luật chỉ thêm thoát dấu nháy đơn sai, rồi đưa chuỗi ấy vào shell**
  Người dùng thấy gì: Tên nhánh hay tên tệp có dấu nháy đơn làm phép kiểm chống sửa khuôn cũ bị hỏng, hoặc có thể bị lợi dụng để chạy lệnh lạ trên máy chạy kiểm.
  Căn cứ: Khả năng gặp thấp vì tên do người trong kho đặt, người dùng sản phẩm không bị ảnh hưởng và sửa sau rẻ.
  file: `collector/contract/luat/chi-them.mjs`
  severity: low
  Đề xuất: known-limits

- **Phép đo CI thật (E13) in commit của lượt nhưng không so với mã đang chấm, nên lượt cũ vẫn cho XANH**
  Người dùng thấy gì: Sau này nếu quy trình kiểm tự động hay bộ thu thay đổi, phép nghiệm thu vẫn báo xanh nhờ kết quả chạy thử cũ, nên không còn chứng được gì cho mã mới.
  Căn cứ: Không ảnh hưởng người dùng hay dữ liệu, các lượt kiểm thường trên mỗi thay đổi vẫn chạy, và chỉ cần lưu ý khi đọc bằng chứng.
  file: `_acceptance/test-hop-dong-hai-phia/rang/ci-that.mjs`
  severity: medium
  Đề xuất: known-limits

- **bo-ghi.mjs tuyên quét «mọi chỗ tạo bản thu» nhưng bỏ sót pipeline/backfill-s03-media-2511.mjs mà không báo**
  Người dùng thấy gì: Phép dò tìm bộ thu có thể bỏ sót chỗ ghi bản thu viết theo kiểu khác, khiến một bộ thu mới chạy mà không ai kiểm bản ghi của nó.
  Căn cứ: Chỗ đang bị sót là công cụ tải bù chạy một lần, rủi ro chỉ đến khi thêm bộ thu mới và mở rộng phép dò sau này không tốn kém.
  file: `_acceptance/test-hop-dong-hai-phia/rang/bo-ghi.mjs`
  severity: medium
  Đề xuất: known-limits

- **Test bên thu tự gõ schemaVersion của manifest cho sáu bộ thu, nên bộ thu khai sai phiên bản vẫn xanh**
  Người dùng thấy gì: Với sáu bộ thu, phép thử tự điền số phiên bản, nên nếu bộ thu khai sai phiên bản thì phép thử vẫn đạt và lỗi chỉ lộ khi chạy thật.
  Căn cứ: Bản thu thô vẫn được giữ nguyên nên không mất dữ liệu, lỗi sẽ lộ ở bước nạp và bổ sung phép thử sau được.
  file: `collector/src/test/hop-dong-ben-thu.test.ts`
  severity: medium
  Đề xuất: known-limits

- **Hình 4 (assertion âm-tính-một-mình): E10 chỉ đòi «0 HỎNG», bản BỎ QUA cũng tính là đạt; câu «quỹ căn S09 23/12 ĐẠT» không được assert**
  Người dùng thấy gì: Phép nghiệm thu trên kho thật coi bản bị bỏ qua như không có lỗi, nên nếu cả một loại bản thu bị bỏ qua thì vẫn báo xanh.
  Căn cứ: Không đổi dữ liệu hay hành vi đang chạy, số bản bị bỏ qua vẫn được in ra để người đọc thấy, và siết phép đo sau rẻ.
  file: `_acceptance/test-hop-dong-hai-phia/rang/kho.mjs`
  severity: medium
  Đề xuất: known-limits

- **Hình 3 (assert «chuỗi có mặt»): lượt CI cấy lỗi bộ ghi được chứng bằng hai chuỗi vốn có trong nhật ký xanh**
  Người dùng thấy gì: Phép nghiệm thu cho lượt chạy thử cấy lỗi bộ thu chỉ tìm vài chữ vốn có cả khi chạy tốt, nên một lỗi khác làm đỏ cũng được tính là đã bắt đúng lỗi.
  Căn cứ: Không ảnh hưởng người dùng hay dữ liệu, chỉ làm bằng chứng yếu hơn, và đã được ghi nhận trong hồ sơ.
  file: `_acceptance/test-hop-dong-hai-phia/rang/ci-that.mjs`
  severity: medium
  Đề xuất: known-limits

- **Hình 6 (đo thứ cố định thay vì cây đang kiểm): E13 đọc bốn mã lượt CI ghi cứng, headSha chỉ được in**
  Người dùng thấy gì: Phép nghiệm thu đọc lại bốn lượt chạy thử cố định, nên nếu quy trình kiểm tự động bị sửa hỏng sau này thì chạy lại vẫn báo xanh.
  Căn cứ: Không chạm người dùng hay dữ liệu, chỉ là bằng chứng của một thời điểm, và hồ sơ đã ghi nhận hạn chế này.
  file: `_acceptance/test-hop-dong-hai-phia/rang/ci-that.mjs`
  severity: medium
  Đề xuất: known-limits

- **Hình 2 (khuôn viết tay, không rút từ bộ ghi): sáu ca bên thu tự gõ schemaVersion của tệp mô tả**
  Người dùng thấy gì: Với sáu bộ thu, phép thử tự điền số phiên bản và thống kê lượt thu, nên nếu bộ thu ghi sai hai thứ này thì phép thử vẫn đạt và lỗi chỉ lộ khi chạy thật.
  Căn cứ: Không mất hay lộ dữ liệu vì bản thu thô vẫn còn, lỗi sẽ lộ ở bước nạp và bổ sung phép thử sau được.
  file: `collector/src/test/hop-dong-ben-thu.test.ts`
  severity: medium
  Đề xuất: known-limits

- **Hình 5 (tuyên quét LỚP nhưng chỉ có điểm-case): bộ dò «mọi chỗ tạo bản thu» chỉ nhận schemaVersion là chữ số, và ghép theo tệp**
  Người dùng thấy gì: Phép dò tìm bộ thu có thể bỏ sót bộ thu mới viết theo một số kiểu, khiến bộ thu đó chạy mà không ai kiểm bản ghi của nó.
  Căn cứ: Các bộ thu hiện có vẫn được thử, rủi ro chỉ đến khi thêm bộ mới và mở rộng phép dò sau không tốn kém.
  file: `_acceptance/test-hop-dong-hai-phia/rang/bo-ghi.mjs`
  severity: medium
  Đề xuất: known-limits

- **Hình 5 (tuyên quét LỚP nhưng chỉ có điểm-case): E5 đổi mọi ô vàng cùng lúc nên hai ô vàng không test nào đọc vẫn được tính là «bị bắt»**
  Người dùng thấy gì: Hai giá trị mẫu ở hai phần thu ngoài phạm vi không được phép thử nào đọc, nên cách tính chúng có đổi cũng không ai báo.
  Căn cứ: Hai phần ấy một cái không có mã trong kho, một cái chỉ chạy bù một lần, nên hậu quả nhẹ và không đụng dữ liệu người dùng.
  file: `_acceptance/test-hop-dong-hai-phia/rang/dot-bien.mjs`
  severity: medium
  Đề xuất: known-limits

- **Hình 4 (assertion âm-tính-một-mình): phép soát «test không trỏ vào dữ liệu thật» không có chiều đỏ**
  Người dùng thấy gì: Phép soát bảo đảm phép thử không đụng dữ liệu thật chưa được chứng là bắt được vi phạm, và bỏ qua phép thử cũ vừa sửa.
  Căn cứ: Chưa thấy phép thử nào đụng dữ liệu thật, đây chỉ là lớp canh còn yếu và siết sau rẻ.
  file: `_acceptance/test-hop-dong-hai-phia/rang/khong-doi.mjs`
  severity: low
  Đề xuất: known-limits

- **Hình 4 (assertion âm-tính-một-mình): vế «lệnh kiểm không in tên lạ» của E11 không thể đỏ, và E12 gộp hai lệnh nên không lộ điều đó**
  Người dùng thấy gì: Một nửa của lời hứa che tên nguồn chưa có phép thử đủ mạnh, nên nếu sau này phần che ở phép kiểm một bản thu bị gỡ thì có thể không ai báo.
  Căn cứ: Hiện chưa thấy tên nào bị lộ, giới hạn này đã được khai trong hồ sơ và bổ sung phép thử sau được.
  file: `collector/contract/luat/che-ten.test.mjs`
  severity: low
  Đề xuất: known-limits

⚠ Cụm ngoài vùng phủ: 2/19 lỗi rơi vào file không bộ đo nào phủ (_acceptance/test-hop-dong-hai-phia/rang/bo-ghi.mjs) — dừng và quyết: mở rộng hợp đồng hay rút phạm vi.
