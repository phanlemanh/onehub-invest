# Review findings: bat-doi-gia-cung-can (round 2)

## Trong hợp đồng

- **Hình dạng 4 (chiều đỏ không ghim thông điệp): ba-loi.sh nhận mọi deepStrictEqual là «đỏ ở phép so dòng lịch sử», không phân biệt với assert đối chứng chạy trước** — `_acceptance/bat-doi-gia-cung-can/probes/ba-loi.sh:15` · low · AC: AC-3
  Dòng 15–16 kết luận «2 ca bài muộn đỏ ở phép so dòng lịch sử» chỉ bằng cách đếm: 2 dòng `not ok … bài muộn`, 2 `code: 'ERR_ASSERTION'`, 2 `operator: 'deepStrictEqual'`.  Mỗi ca bài muộn trong pipeline/tests/doi-gia-transform.itest.mjs có HAI phép deepEqual trên lịch sử. Phép thứ nhất là đối chứng mang thông điệp «trước bài muộn», chạy trước khi cấy bài muộn. Phép thứ hai là `assert.deepEqual(cap3(ls), mong(...))`, tức phép cần đỏ. Cả hai ra cùng code và cùng operator.  Nếu cây 49cb0508f hỏng ngay ở lượt nạp đầu (ví dụ tệp test của nhánh lệch với mã cũ nên lịch sử rỗng), cả hai ca dừng ở «trước bài muộn». Khi đó probe vẫn in chiều đỏ đạt và XANH, dù chưa hề đo bộ ghi khi có bài muộn.  AC-3 đòi «thông điệp ghim dòng lệch» và E3 đòi «đỏ vì dòng lệch». Probe không kiểm thông điệp, không loại trừ chuỗi «trước bài muộn», không so expected/actual, và khi đạt cũng không in dòng lệch.  Giới hạn: đây là kết luận từ đọc mã. Nhật ký do.log duy nhất có sẵn bị ngắt giữa chừng, nên chưa có bằng chứng ca đỏ hiện dừng ở assert nào.

## Ngoài hợp đồng — người quyết ở Gate 2

Các lỗi dưới đây nằm ngoài phạm vi đã duyệt ở Cổng Phạm vi và CHƯA qua bác bỏ đối kháng — người quyết, máy không sửa và không chấm thứ máy không được sửa.

- **Viết lại dungGiaTin làm hỏng phép đo đã ký của GT6 (E4 và E6, lich-su-gia.sh thoát 1) (r1)**
  Người dùng thấy gì: Một phép kiểm đã ký của tính năng đổi giá trước đó không còn chạy được, nên lần đo lại bắt buộc trước khi ký sẽ đỏ. Người dùng cổng chưa thấy gì khác, nhưng việc bật tính năng bị kẹt cho tới khi phép kiểm ấy được xử lý.
  Căn cứ: Không lộ hay mất dữ liệu nhưng chặn bước đo lại mà hợp đồng đã hẹn trước khi ký, và đổi một phép đo đã ký cần người duyệt nên không thể chỉ ghi là hạn chế rồi bỏ qua.
  file: `pipeline/lib/lich-su-gia.mjs`
  severity: high
  Đề xuất: new-contract

- **gomDoiGia: tin chỉ ghi giá/m² bị loại khỏi cụm SAU khi đã lấp trường của cụm, nên hai tin cùng căn chỉ khác giá không được gộp (r1)**
  Người dùng thấy gì: Khi có một bài chỉ ghi giá trên mét vuông lệch giá chen vào, hai bài khác của cùng căn có thể không được gộp: người xem thấy hai dòng và không thấy lần đổi giá. Trên dữ liệu đo ngày 23/12 chưa gặp trường hợp nào.
  Căn cứ: Hậu quả là lặp dòng và thiếu một mốc đổi giá, không lộ hay mất dữ liệu gốc, hiện chưa xảy ra trên dữ liệu thật; lưu ý số đếm cặp chỉ khác giá lúc áp có thể khiến phải lùi nếu ca này xuất hiện.
  file: `pipeline/lib/gom-tin-hai-tang.mjs`
  severity: medium
  Đề xuất: known-limits

- **kiem_do trả thành công khi psql lỗi, nên đối chứng xanh «nối hai bước» xanh giả (r1 · tệp đã đổi)**
  Người dùng thấy gì: Trong buổi diễn tập, một bước đối chứng có thể báo đạt ngay cả khi lệnh kiểm không chạy được. Người đọc kết quả có thể tin là đã kiểm trong khi chưa.
  Căn cứ: Chỉ ảnh hưởng độ tin của một dòng đối chứng nội bộ, không đụng dữ liệu người dùng và nhìn số trống trong kết quả là nhận ra được.
  file: `_acceptance/bat-doi-gia-cung-can/probes/dien-tap.sh`
  severity: low
  Đề xuất: known-limits

- **Hình dạng 5 (chỉ có điểm-ca, không có ca biên): ngưỡng 2% của AC-5 không được ghim (r1 · tệp đã đổi)**
  Người dùng thấy gì: Nếu sau này ai đó đổi mức lệch 2% thành con số khác, các phép kiểm vẫn báo đạt. Khi ấy tin có thể được gộp hay tách sai mà không ai biết.
  Căn cứ: Hành vi hiện tại đúng, chỉ là con số chưa được giữ chặt; không ảnh hưởng người dùng lúc này và bổ sung sau thì rẻ.
  file: `pipeline/scripts/gom-tin-doi-gia.test.mjs`
  severity: medium
  Đề xuất: known-limits

- **Hình dạng 3 (kiểm «có khác» thay cho quan hệ): E1 chấp nhận mọi giá trị giá/m² ở tin có diện tích đổi (r1)**
  Người dùng thấy gì: Phép so trên dữ liệu thật đếm được những tin đổi giá trên mét vuông do có thêm diện tích, nhưng không kiểm con số mới có đúng không. Nếu tính sai ở dữ liệu thật, người xem có thể thấy giá trên mét vuông sai mà phép so vẫn báo đạt.
  Căn cứ: Chỉ vài tin trên bản đo thuộc nhóm này và cách tính đã được kiểm riêng ở ca thử, nên rủi ro thấp và không làm mất dữ liệu gốc.
  file: `_acceptance/bat-doi-gia-cung-can/probes/so-tin.mjs`
  severity: medium
  Đề xuất: known-limits

- **Hình dạng 4 (âm tính một mình): «0 tin quá 1 tỷ/m²» của E1 không có đối chứng dương (r1)**
  Người dùng thấy gì: Phép đếm tin có giá trên mét vuông vô lý chưa được chứng là phát hiện được khi có lỗi. Nó có thể báo không có tin nào dù thực tế còn, và người xem thấy giá vô lý.
  Căn cứ: Trần giá đã có ca thử riêng và giá gốc không bị đụng, nên hậu quả nhẹ và bổ sung đối chứng sau thì rẻ.
  file: `_acceptance/bat-doi-gia-cung-can/probes/khung.sh`
  severity: medium
  Đề xuất: known-limits

- **Hình dạng 2 (dữ liệu giả viết tay): cảnh báo công tắc gõ tay chỉ đo trên client giả, không đo ở lượt nạp (r1 · tệp đã đổi)**
  Người dùng thấy gì: Cảnh báo khi công tắc được bật bằng tay chưa được thử trong một lượt nạp thật. Nếu nó không hiện, người vận hành có thể không biết công tắc đã bị bật ngoài lệnh có kiểm.
  Căn cứ: Chỉ là lời nhắc cho người vận hành, lượt nạp vẫn chạy theo công tắc dù có cảnh báo hay không, không ảnh hưởng dữ liệu.
  file: `pipeline/scripts/cong-tac-gom-tin.test.mjs`
  severity: low
  Đề xuất: known-limits

- **Hình dạng 4 (âm tính một mình): đối chứng xanh của lệnh kiểm trong diễn tập vẫn đạt khi psql lỗi (r1 · tệp đã đổi)**
  Người dùng thấy gì: Một bước đối chứng trong buổi diễn tập có thể báo đạt dù không đo được gì. Người đọc kết quả có thể yên tâm nhầm.
  Căn cứ: Chỉ ảnh hưởng một dòng đối chứng nội bộ, không đụng dữ liệu người dùng và sửa sau rẻ.
  file: `_acceptance/bat-doi-gia-cung-can/probes/dien-tap.sh`
  severity: low
  Đề xuất: known-limits

Cụm ngoài vùng phủ: cluster: n-a (không đo được — không eval nào khai paths, hoặc dưới ngưỡng cụm).
