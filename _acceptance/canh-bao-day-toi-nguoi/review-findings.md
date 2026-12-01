# Review findings — canh-bao-day-toi-nguoi (round 2)

## Trong hợp đồng

Findings: không có.

## Ngoài hợp đồng — người quyết ở Gate 2

Các lỗi dưới đây nằm ngoài phạm vi đã duyệt ở Cổng Phạm vi và CHƯA qua bác bỏ đối kháng — người quyết, máy không sửa và không chấm thứ máy không được sửa.

- **Mất tệp trạng thái thì issue đang mở không bao giờ được đóng khi điều kiện đã hồi**
  Người dùng thấy gì: Nếu tệp nhớ trạng thái trên máy bị mất đúng lúc có cảnh báo đang mở, khi sự cố hết cảnh báo đó vẫn treo mở trên GitHub cho đến khi có người tự đóng.
  Căn cứ: Hậu quả nhẹ: không mất dữ liệu, không báo sai, chỉ thừa một cảnh báo cũ và người dùng đóng tay được trong vài giây; tình huống mất tệp trạng thái hiếm.
  file: `scripts/lib/canh-bao/so-viec.mjs`
  severity: medium
  Đề xuất: known-limits

- **Khoá lượt có TOCTOU: rmSync trước openSync('wx') phá tính độc quyền**
  Người dùng thấy gì: Nếu hai lượt kiểm tra khởi động gần như cùng một khoảnh khắc, có thể cùng gửi một cảnh báo hai lần và tạo ra hai issue giống nhau.
  Căn cứ: Chỉ xảy ra khi chạy tay trùng đúng lượt tự động; hậu quả là thừa một issue, không mất dữ liệu và đóng tay được.
  file: `scripts/canh-bao-day.mjs`
  severity: low
  Đề xuất: known-limits

- **Chú thích ngưỡng facts-cu lệch với hằng số**
  Người dùng thấy gì: Một dòng chú thích trong mã ghi sai con số ngưỡng cảnh báo dữ liệu cũ; người dùng cuối không thấy gì khác, cảnh báo vẫn mở đúng ngưỡng.
  Căn cứ: Không ảnh hưởng người dùng, chỉ có thể làm người đọc mã hiểu nhầm; sửa rẻ nhưng không cấp bách.
  file: `scripts/lib/canh-bao/dieu-kien.mjs`
  severity: low
  Đề xuất: wont-fix

- **Issue đang mở nhưng không có trong tệp trạng thái thì không bao giờ được đóng**
  Người dùng thấy gì: Khi máy mất bộ nhớ trạng thái mà sự cố đã hết, cảnh báo cũ trên GitHub không tự đóng và nằm đó như thể sự cố còn.
  Căn cứ: Nhẹ và tự gỡ được bằng một lần đóng tay; chỉ gây nhiễu chứ không mất tin hay báo sót sự cố.
  file: `scripts/lib/canh-bao/so-viec.mjs`
  severity: medium
  Đề xuất: known-limits

- **Gửi `mo` của job-fail hỏng thì không thử lại được vì vạch nước đã tiến**
  Người dùng thấy gì: Khi sau này bật cảnh báo cho lỗi job, nếu lần gửi đầu hỏng thì cảnh báo đó có thể mất hẳn, không được gửi lại.
  Căn cứ: Hiện chưa gây hại vì chưa có job nào được bật; nên ghi lại để xử lý cùng lúc bật cảnh báo job, nếu quên thì sẽ lặng lẽ mất cảnh báo.
  file: `scripts/canh-bao-day.mjs`
  severity: low
  Đề xuất: known-limits

- **Khoá lượt bị xoá vô điều kiện trước `openSync(wx)` nên mất tính loại trừ**
  Người dùng thấy gì: Hai lượt kiểm tra chạy sát nhau có thể cùng gửi và tạo cảnh báo trùng; hiếm gặp, đôi khi lượt kiểm tra thoát với lỗi.
  Căn cứ: Hiếm và nhẹ: thừa một issue hoặc một lượt báo lỗi, lượt 5 phút sau tự chạy lại bình thường.
  file: `scripts/canh-bao-day.mjs`
  severity: low
  Đề xuất: known-limits

- **Hình dạng 1 (đo chỉ dẫn/hàm phụ thay vì đầu ra): ca «thiếu DATABASE_URL» lại ĐẶT DATABASE_URL, nên đường thiếu biến môi trường không được đo đầu-cuối**
  Người dùng thấy gì: Bài kiểm tra chưa chứng minh trọn vẹn rằng khi máy thiếu cấu hình kết nối dữ liệu thì cảnh báo mô hình hỏng vẫn chạy; sau này sửa mã nhầm có thể không bị bắt.
  Căn cứ: Hiện mã chạy đúng, chỉ là lưới an toàn khi sửa về sau mỏng hơn; bổ sung test sau rẻ và không ảnh hưởng người dùng hôm nay.
  file: `scripts/canh-bao-day.test.mjs`
  severity: high
  Đề xuất: known-limits

- **Thiếu thư mục state/ thì lượt nào cũng thoát 0 và báo 'lượt trước còn chạy', không cảnh báo nào được gửi (r1 · tệp đã đổi)**
  Người dùng thấy gì: Trên máy mới chưa có thư mục lưu trạng thái, bộ báo động chạy mà không gửi cảnh báo nào và cũng không báo lỗi, nên sự cố có thể không ai biết.
  Căn cứ: Chỉ xảy ra trên máy mới hay worktree mới, dễ sửa sớm và nên sửa trước khi cài lịch chạy thật, nhưng hậu quả là cảnh báo câm nên không nên bỏ qua.
  file: `scripts/canh-bao-day.mjs`
  severity: medium
  Đề xuất: new-contract

- **Mất hoặc hỏng tệp trạng thái thì issue đang mở không bao giờ được đóng khi điều kiện đã hồi (r1 · tệp đã đổi)**
  Người dùng thấy gì: Nếu tệp trạng thái cục bộ bị mất đúng lúc sự cố đã qua, một thẻ cảnh báo có thể nằm mở mãi trên GitHub cho tới khi ai đó đóng tay.
  Căn cứ: Hiếm gặp và hậu quả nhẹ vì chỉ là thẻ thừa người dùng đóng tay được, không mất dữ liệu.
  file: `scripts/lib/canh-bao/so-viec.mjs`
  severity: medium
  Đề xuất: known-limits

- **Bộ soát tầng A lấy tên nguồn từ seed migration, không dùng docSourceNameEntries như design và các đường ra khác (r1)**
  Người dùng thấy gì: Bộ kiểm tên nguồn thật trước khi gửi ra ngoài yếu hơn bộ kiểm chuẩn của hệ thống, có thể bỏ sót một số tên nguồn chỉ có trong sổ nguồn trên máy.
  Căn cứ: Nội dung gửi đi là khuôn đóng nên khả năng rò thực tế thấp, nhưng nên ghi rõ để khỏi tưởng bộ kiểm này mạnh bằng bộ chuẩn.
  file: `scripts/lib/canh-bao/soat.mjs`
  severity: medium
  Đề xuất: known-limits

- **Thẻ Cổng và chú thích mã còn ngưỡng facts 45′ và «một tuần log» cũ sau lời sửa của Mạnh (120′, 24/11→30/11) (r1)**
  Người dùng thấy gì: Thẻ trình ký còn ghi con số cũ nên người ký có thể đọc nhầm ngưỡng cảnh báo, và khi log quá dài thì lỗi đẩy số liệu có thể tự coi như đã ổn.
  Căn cứ: Sửa chữ trên thẻ rẻ và nên làm trước khi ký, còn phần log dài chỉ ảnh hưởng khi lỗi kéo dài hàng chục ngày.
  file: `_acceptance/canh-bao-day-toi-nguoi/card-plain.json`
  severity: low
  Đề xuất: known-limits

- **facts-cu im lặng khi đuôi 2 MB của cloud-sync.log không còn lần đẩy thành công nào (r1)**
  Người dùng thấy gì: Nếu việc đẩy số liệu hỏng liên tục rất lâu hoặc log vừa bị cắt, cảnh báo số liệu cũ có thể không báo hoặc tự đóng.
  Căn cứ: Chỉ xảy ra khi lỗi kéo dài hàng chục ngày hoặc sau khi log bị xoay, và các cảnh báo khác vẫn bắt được sự cố lớn.
  file: `scripts/lib/canh-bao/doc-nguon.mjs`
  severity: medium
  Đề xuất: known-limits

- **Khoá lượt: catch nuốt mọi lỗi openSync thành «lượt trước còn chạy», thoát 0; xoá khoá trước khi mở «wx» làm mất tác dụng loại trừ (r1 · tệp đã đổi)**
  Người dùng thấy gì: Khoá chống chạy chồng không đáng tin, và một lỗi lạ khi mở khoá bị hiểu thành lượt trước còn chạy nên bộ báo động có thể im lặng.
  Căn cứ: Chạy chồng ít xảy ra với lịch 5 phút, còn lỗi nuốt im thì nên sửa cùng việc thư mục trạng thái.
  file: `scripts/canh-bao-day.mjs`
  severity: low
  Đề xuất: new-contract

- **Issue mồ côi không bao giờ đóng khi mất tệp trạng thái lúc điều kiện đã hồi (r1 · tệp đã đổi)**
  Người dùng thấy gì: Mất tệp trạng thái đúng lúc sự cố qua thì thẻ cảnh báo nằm mở mãi cho tới khi đóng tay.
  Căn cứ: Hiếm và nhẹ, người dùng đóng tay được ngay, không mất dữ liệu.
  file: `scripts/lib/canh-bao/so-viec.mjs`
  severity: low
  Đề xuất: known-limits

- **job-fail: luật giữ-tới-khi-ok là mã chết, issue sẽ đóng sau 10′ dù job chưa hồi (hiện chưa chạy vì JOB_BAT rỗng) (r1 · tệp đã đổi)**
  Người dùng thấy gì: Khi sau này bật báo lỗi cho từng job, thẻ cảnh báo có thể tự đóng quá sớm dù job chưa chạy lại được.
  Căn cứ: Hiện chưa có job nào được bật nên chưa ảnh hưởng ai, chỉ cần ghi lại để sửa cùng lúc bật job đầu tiên.
  file: `scripts/lib/canh-bao/dieu-kien.mjs`
  severity: low
  Đề xuất: known-limits

- **Hình dạng 2 (fixture viết tay đúng khuôn bên đọc): AC-6 tự viết danh sách log job và dòng AUTH FAIL, không đi qua writer (r1 · tệp đã đổi)**
  Người dùng thấy gì: Nếu bộ thu đổi cách ghi dòng lỗi đăng nhập, bài kiểm vẫn xanh trong khi báo động thật không còn nhận ra dòng đó.
  Căn cứ: Rủi ro chỉ có khi bộ thu đổi chữ, và phát hiện được khi tuần khoẻ phát lại log thật.
  file: `scripts/canh-bao-day.test.mjs`
  severity: medium
  Đề xuất: known-limits

- **Hình dạng 5 (tuyên lớp, chỉ có điểm-case): kiểm tĩnh import chỉ bắt dạng `import … from` một dòng, chiều đỏ chỉ có spawn (r1 · tệp đã đổi)**
  Người dùng thấy gì: Bài kiểm chặn việc gọi công cụ ngoài còn lỗ hổng, nên về sau có thể có người nạp thêm thứ không được phép mà bài kiểm không báo.
  Căn cứ: Hiện chưa có vi phạm thật và mã chỉ đổi qua duyệt, nên rủi ro thấp.
  file: `scripts/canh-bao-day.test.mjs`
  severity: low
  Đề xuất: known-limits

- **Hình dạng 1 (đo chỉ dẫn thay vì đầu ra): test «ngưỡng là bản duy nhất» chỉ đọc giá trị hằng (r1 · tệp đã đổi)**
  Người dùng thấy gì: Bài kiểm không chứng minh được rằng mọi nơi đều dùng chung một bảng ngưỡng, nên có thể có chỗ ghi cứng con số mà không ai biết.
  Căn cứ: Ca biên đã đo hành vi thật tại ngưỡng nên hậu quả nhỏ, sửa không đáng công.
  file: `scripts/canh-bao-day.test.mjs`
  severity: low
  Đề xuất: wont-fix

Cụm ngoài vùng phủ: cluster: n-a (không đo được — không eval nào khai paths, hoặc dưới ngưỡng cụm).
