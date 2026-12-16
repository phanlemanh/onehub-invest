# Review findings: so-thuc-the (round 4)

## Trong hợp đồng

(không có)

## Ngoài hợp đồng — người quyết ở Gate 2

Các lỗi dưới đây nằm ngoài phạm vi đã duyệt ở Cổng Phạm vi và CHƯA qua bác bỏ đối kháng — người quyết, máy không sửa và không chấm thứ máy không được sửa.

- **Kỳ vọng E1 (giờ bộ chấm đã đọc đủ câu) trỏ tới ca «AC-2/thieu-loi» trong kiem.test.mjs, nhưng ca này không tồn tại**
  Người dùng thấy gì: Một dòng mô tả trong bộ chấm gọi sai tên ca thử, nên bộ chấm có thể ghi phần kiểm chiều đỏ là không xác minh được. Tính năng cho người dùng không đổi, chỉ hồ sơ nghiệm thu có thể bị đọc nhầm.
  Căn cứ: Hậu quả nhẹ: không mất hay lộ dữ liệu, chỉ là hồ sơ có thể ghi thiếu một ý, và sửa lại một câu chữ sau này rất rẻ.
  file: `_acceptance/so-thuc-the/evals.yaml`
  severity: low
  Đề xuất: known-limits

- **s4-args-r3 gắn tiền tố môi trường vào lệnh của E7b dù E7b chỉ mang sang, nên run-log ghi lượt r2 dưới một lệnh chưa từng chạy, và lỗi lan sang carriedEvals của lượt 4**
  Người dùng thấy gì: Sổ bằng chứng ghi một lượt chấm cũ kèm lệnh có thêm thiết lập môi trường mà lượt đó chưa từng dùng. Kết quả đạt hay không không đổi, chỉ người đọc hồ sơ có thể hiểu sai môi trường đã chấm.
  Căn cứ: Hậu quả nhẹ: kết quả chấm vẫn đúng, không ảnh hưởng người dùng, còn sửa sổ chỉ-thêm đòi hỏi dòng đính chính và công sức vượt xa lợi ích.
  file: `_acceptance/so-thuc-the/s4-args-r3.json`
  severity: low
  Đề xuất: wont-fix

- **Câu hỏi E9 (AC-9) và tiêu chí của 9 eval bị cắt cụt khi chuyển sang lượt chấm: hội đồng chấm PASS trên câu hỏi dở dang, và bản PASS đó được giữ nguyên sang vòng 3 (r3)**
  Người dùng thấy gì: Hội đồng chấm phần đánh giá định nghĩa của sổ thực thể đã đọc một câu hỏi bị cắt dở, nên kết quả đạt có thể chưa soát hết các điểm cần soát. Người ký phiếu nghiệm thu cũng đọc tiêu chí bị cắt bớt, và bản chấm cũ có thể bị giữ lại thay vì chấm lại.
  Căn cứ: Sổ thực thể và lệnh kiểm vẫn chạy đúng, chỉ độ tin cậy của một lần chấm bằng mắt người bị giảm, và người ký có thể tự đọc lại định nghĩa trước khi ký nên không mất hay lộ dữ liệu.
  file: `_acceptance/so-thuc-the/s4-args-r2.json`
  severity: medium
  Đề xuất: known-limits

- **Đường chọn DB mới của test rơi về chính địa chỉ DB chung `oneinvest` khi CI=true, trong khi tệp này chạy lệnh dựng và xoá (CREATE TABLE, CREATE DATABASE, DROP … WITH (FORCE)), trái quy ước HT35 (r2)**
  Người dùng thấy gì: Nếu ai đó chạy bộ thử bằng tay trên máy thu với cờ CI bật mà quên chỉ DB riêng, bộ thử sẽ nối vào kho dữ liệu thật của máy và tạo rồi xoá bảng, DB tạm ở đó. Chạy qua lệnh test chuẩn thì không bị.
  Căn cứ: Chỉ dính khi chạy tay sai cách, các bảng và DB tạm có tên riêng nên dữ liệu thật không bị mất, nhưng có thể khoá bảng thật trong giây lát; sửa sau rẻ và đã có hàng HT36 đang đóng lớp này.
  file: `pipeline/so-thuc-the/kiem.test.mjs`
  severity: medium
  Đề xuất: known-limits

- **Khi CI=true mà không có DATABASE_URL, test tự trỏ vào DB chung localhost:5433/oneinvest của máy local và chạy DDL trên đó (r2)**
  Người dùng thấy gì: Chạy bộ thử bằng tay với cờ CI bật mà không chỉ DB riêng sẽ khiến bộ thử dùng kho dữ liệu chung của máy để dựng thử và xoá. Người dùng cuối không thấy gì, nhưng máy thu có thể bị khoá bảng ngắn.
  Căn cứ: Hậu quả nhẹ và tự hết, không mất dữ liệu thật, chỉ xảy ra khi chạy tay sai cách; ghi lại như hạn chế đã biết rồi để hàng dọn DB chung xử lý chung.
  file: `pipeline/so-thuc-the/kiem.test.mjs`
  severity: low
  Đề xuất: known-limits

- **Hình dạng 5 — bài thử nói mọi ca có kho dữ liệu đều chạy nhưng không đếm số ca đã chạy; từ vòng này một lượt bỏ qua cả 25 ca ấy vẫn báo xanh (r2)**
  Người dùng thấy gì: Nếu bộ thử chạy mà không có kho dữ liệu, 25 ca kiểm kho sẽ bị bỏ qua nhưng vẫn báo xanh, nên có thể tưởng đã kiểm trong khi chưa. Các lệnh chấm chuẩn luôn có kho nên chưa xảy ra.
  Căn cứ: Chỉ hiện khi chạy ngoài đường chuẩn, người chạy tự thấy số ca bị bỏ qua và chạy lại được; không ảnh hưởng dữ liệu hay người dùng, sửa sau rẻ.
  file: `pipeline/so-thuc-the/kiem.test.mjs`
  severity: low
  Đề xuất: known-limits

- **Test chạy DDL trên DB do DATABASE_URL trỏ tới mà không có rào tên DB (lệch quy ước chotDbThu của HT35) (r1)**
  Người dùng thấy gì: Nếu ai đó chạy bài thử này trực tiếp khi đang trỏ vào kho dữ liệu máy thu, bài thử có thể tạm khoá một bảng quan trọng và làm chậm việc ghi dữ liệu ban đêm.
  Căn cứ: Chỉ xảy ra khi chạy tay sai cách, không làm mất dữ liệu, tự hết khi bài thử xong; sửa sau rẻ.
  file: `pipeline/so-thuc-the/kiem.test.mjs`
  severity: medium
  Đề xuất: known-limits

- **Ca AC-6 tạo DB trong vùng tên dành riêng cho bản chép máy thu (oneinvest_may_thu*) trên cụm dùng chung (r1)**
  Người dùng thấy gì: Nếu bài thử bị ngắt giữa chừng, một kho dữ liệu tạm có tên giống bản chép máy thu có thể nằm lại và không công cụ nào tự dọn.
  Căn cứ: Hậu quả nhẹ, hiếm gặp, không mất dữ liệu thật và người dùng tự xoá được bằng tay.
  file: `pipeline/so-thuc-the/kiem.test.mjs`
  severity: low
  Đề xuất: wont-fix

- **kiem-khoi-to-chuc.mjs thoát 0 im lặng, không kiểm gì, khi gọi qua đường dẫn symlink (r1)**
  Người dùng thấy gì: Nếu gọi bộ kiểm khối thuật ngữ qua đường dẫn tắt, nó báo xanh mà không kiểm gì, có thể làm người duyệt tưởng đã kiểm.
  Căn cứ: Chỉ dính khi đổi cách gọi, hiện chưa xảy ra; người chạy lại bằng đường thật là có kết quả đúng, sửa sau rẻ.
  file: `pipeline/so-thuc-the/kiem-khoi-to-chuc.mjs`
  severity: low
  Đề xuất: known-limits

- **Lỗi đọc CONTEXT.md, mappings.yaml hay docs/adr thoát mã 1 («có lệch») kèm stack trace, thay vì mã 2 (r1)**
  Người dùng thấy gì: Khi một tệp tài liệu hỏng hay mất, lệnh kiểm báo như thể sổ bị lệch thay vì báo hạ tầng lỗi, nên người đọc có thể hiểu sai nguyên nhân.
  Căn cứ: Vẫn báo đỏ nên không lọt lỗi thật, chỉ sai nhãn nguyên nhân; sửa sau rẻ.
  file: `pipeline/so-thuc-the/kiem.mjs`
  severity: low
  Đề xuất: known-limits

- **Thẻ Cổng Phạm vi ghi «không thêm/sửa term nào trong CONTEXT.md» trong khi hàng thêm thuật ngữ «Tổ chức» (r1 · tệp đã đổi)**
  Người dùng thấy gì: Thẻ trình người ký nói không có từ vựng mới, trong khi thực tế có thêm một thuật ngữ, nên người ký có thể xem thiếu chỗ này.
  Căn cứ: Cổng Phạm vi đã duyệt và thuật ngữ nằm rõ trong hợp đồng; chỉ là ghi chú cũ, không ảnh hưởng người dùng cuối.
  file: `_acceptance/so-thuc-the/card.html`
  severity: low
  Đề xuất: known-limits

- **Hình dạng 5 — tuyên quét lớp nhưng chỉ có điểm-case: ô giu.khoa của ma trận AC-2 chỉ thử nhánh «bang», bỏ nhánh «tep» (r1)**
  Người dùng thấy gì: Nếu sau này ai làm hỏng phần kiểm khoá của thực thể giữ ở tệp, bài thử vẫn xanh và sổ sai không bị bắt.
  Căn cứ: Hiện chưa sai gì; rủi ro chỉ xuất hiện khi sửa mã sau này và thêm ca thử rất rẻ.
  file: `pipeline/so-thuc-the/lib.mjs`
  severity: medium
  Đề xuất: known-limits

- **Hình dạng 4 — đối chứng dương của AC-6 không cùng điều kiện với ca âm: chạy với CI=true nên không đo được rào theo tên DB (r1)**
  Người dùng thấy gì: Bài thử không chứng minh được rằng kho thử hợp lệ luôn được chấp nhận khi không chạy trong CI, nên một lỗi chặn nhầm có thể lọt.
  Căn cứ: Chỉ làm bài thử yếu hơn lời hứa, không gây hại cho người dùng; bổ sung ca sau rẻ.
  file: `pipeline/so-thuc-the/kiem.test.mjs`
  severity: medium
  Đề xuất: known-limits

- **Hình dạng 5 — hồ sơ tuyên «mỗi chỗ trỏ × bốn trạng thái» nhưng test chỉ có danh sách điểm-case, nhiều loại tham chiếu không có ca nào (r1)**
  Người dùng thấy gì: Hồ sơ nói mọi kiểu tham chiếu đều được thử ở bốn trạng thái, nhưng thực tế một số kiểu chưa có ca thử, nên lỗi ở đó có thể không bị bắt.
  Căn cứ: Mã vẫn đúng hiện nay; chỉ độ tin cậy lời tuyên thấp hơn thực tế, bổ sung ca thử dần được.
  file: `_acceptance/so-thuc-the/card-plain.json`
  severity: medium
  Đề xuất: known-limits

- **Hình dạng 4 — ca «sổ hỏng (không phải danh sách)» không ghim thông điệp: dữ liệu thử rơi vào nhánh YAML hỏng, nhánh «không phải danh sách» không có ca nào (r1)**
  Người dùng thấy gì: Một sổ viết đúng cú pháp nhưng sai hình dạng có thể làm lệnh kiểm chết bằng lỗi khó hiểu mà bài thử không bắt được.
  Căn cứ: Hiếm gặp, vẫn báo đỏ chứ không báo xanh giả, sửa sau rẻ.
  file: `pipeline/so-thuc-the/kiem.test.mjs`
  severity: low
  Đề xuất: known-limits

- **Hình dạng 4 — ô «giu» của ma trận AC-2 không ghim được thông điệp: chuỗi chờ là phần đầu của thông điệp ba trường con (r1)**
  Người dùng thấy gì: Bài thử không phân biệt được lời báo thiếu cả khối nơi giữ với lời báo thiếu từng phần con, nên đổi cách báo lỗi sẽ không bị phát hiện.
  Căn cứ: Chỉ ảnh hưởng độ chính xác lời báo lỗi nội bộ, không mất dữ liệu và không đụng người dùng cuối.
  file: `pipeline/so-thuc-the/kiem.test.mjs`
  severity: low
  Đề xuất: wont-fix

- **Hình dạng 2 — dữ liệu thử viết tay đúng khuôn bên đọc: diff AC-8 và danh sách tệp AC-10 dựng tay, không lấy từ git như evals ghi (r1)**
  Người dùng thấy gì: Bài thử dùng dữ liệu tự dựng thay vì dữ liệu thật từ git như hồ sơ ghi, nên một số lỗi định dạng thực tế có thể không bị bắt trong bài thử.
  Căn cứ: Phần kiểm thật trên git vẫn chạy ở lệnh riêng nên rủi ro thấp; chỉnh lại lời mô tả hoặc dữ liệu thử rẻ.
  file: `pipeline/so-thuc-the/kiem.test.mjs`
  severity: low
  Đề xuất: known-limits

⚠ Cụm ngoài vùng phủ: 2/2 lỗi rơi vào file không bộ đo nào phủ (_acceptance/so-thuc-the/evals.yaml, _acceptance/so-thuc-the/s4-args-r3.json) — dừng và quyết: mở rộng hợp đồng hay rút phạm vi.
