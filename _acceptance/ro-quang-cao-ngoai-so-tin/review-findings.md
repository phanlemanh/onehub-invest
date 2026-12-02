# Review findings: ro-quang-cao-ngoai-so-tin (round 2)

## Trong hợp đồng

## Ngoài hợp đồng — người quyết ở Gate 2

Các lỗi dưới đây nằm ngoài phạm vi đã duyệt ở Cổng Phạm vi và CHƯA qua bác bỏ đối kháng — người quyết, máy không sửa và không chấm thứ máy không được sửa.

- **E10 expected và chú thích đầu gt8-hoi-quy.sh vẫn nói chạy node --test mọi tệp, nhưng script nay bỏ tệp đối chiếu SLT-DC**
  Người dùng thấy gì: Lời mô tả của bước kiểm hồi quy nói chạy đủ sáu tệp test cũ, nhưng thực tế chạy năm tệp, tệp còn lại chạy ở bước kiểm khác. Người chấm đọc có thể hiểu lệch, kết quả kiểm không sai.
  Căn cứ: Hậu quả nhẹ: chỉ là chú thích lệch, không mất dữ liệu hay tính năng, và sửa lại câu chữ sau lúc nào cũng rẻ.
  file: `_acceptance/ro-quang-cao-ngoai-so-tin/evals.yaml`
  severity: low
  Đề xuất: known-limits

- **Hình dạng 4 — assertion âm tính một mình: ca «cụm giá» mới chỉ ghim null, không có đối chứng dương cho phần lẻ «N tỷ M»**
  Người dùng thấy gì: Bài kiểm mới chỉ chứng minh phần lẻ sau «tỷ» không nuốt diện tích hay số phòng, chưa chứng minh giá như «3 tỷ 250» vẫn đọc đúng. Nếu sau này ai làm hỏng việc đọc phần lẻ thì bài kiểm này vẫn xanh.
  Căn cứ: Rủi ro nhẹ và hiếm, chỉ lộ khi có người sửa luật đọc giá sau này; tin rao không bị mất, và thêm ca đối chứng về sau rất rẻ.
  file: `pipeline/scripts/nhan-bai-s03.test.mjs`
  severity: medium
  Đề xuất: known-limits

- **Nhánh data-flow «yeu-cau» không còn khớp bước loại tin của transform: bài tìm mở đầu «cho thuê/bán» bị đẩy sang «Không đọc được» (r1)**
  Người dùng thấy gì: Trên trang Ops, một số bài tìm nhà mở đầu bằng «cho thuê/bán» bị đếm vào «Không đọc được» thay vì «Yêu cầu». Tin trên cổng người dùng không đổi, chỉ số đếm ở Ops lệch nhẹ.
  Căn cứ: Chỉ lệch một vài con số thống kê nội bộ ở Ops, không mất dữ liệu và không ảnh hưởng người dùng cổng; sửa sau không tốn kém.
  file: `pipeline/lib/nhanh-bai-s03.mjs`
  severity: medium
  Đề xuất: known-limits

- **nhanBaiS03 chặn trước suyLoai nên lời tiêm `luatYeuCau` của runTransformZalo không phủ được nhánh Yêu cầu mới (r1 · tệp đã đổi)**
  Người dùng thấy gì: Một phép đo nội bộ về luật nhận diện bài tìm nhà có thể báo xanh hoặc đỏ không đúng lý do. Người dùng cuối không thấy ảnh hưởng.
  Căn cứ: Chỉ ảnh hưởng độ tin cậy của một thước đo nội bộ, không đụng dữ liệu hay cổng; có thể ghi chú và sửa sau.
  file: `pipeline/transform-zalo.mjs`
  severity: low
  Đề xuất: known-limits

- **KHUON_GIA_BAI: lookahead phần lẻ «3 tỷ 250» bị lùi chữ số, nên diện tích và số phòng ngủ bị đọc thành phần lẻ của giá và làm phồng số cụm giá (r1 · tệp đã đổi)**
  Người dùng thấy gì: Một số bài rao một căn có giá nhắc lại kèm diện tích có thể bị coi nhầm là rổ hàng hay quảng cáo, nên tin của căn đó biến mất khỏi cổng mà không có cảnh báo.
  Căn cứ: Tin bị mất lặng lẽ nhưng chỉ ở số ít bài có kiểu viết giá đặc biệt; tin sống lại khi sửa luật rồi chạy lại, nên chấp nhận và ghi vết là hợp lý.
  file: `pipeline/transform-zalo.mjs`
  severity: medium
  Đề xuất: known-limits

- **Hình dạng 1 (đo chỉ dẫn thay vì đầu ra): chiều đỏ E7 «bỏ khoá khỏi BRANCH_KEYS» chỉ bị bắt bởi assert trên hằng danh sách, không bởi đầu ra bộ đọc (r1)**
  Người dùng thấy gì: Một phép kiểm tự động của trang Ops chưa bắt được trường hợp bộ đọc làm rơi số rổ hàng, quảng cáo. Trang hiện vẫn hiện đúng số.
  Căn cứ: Không ảnh hưởng người dùng hiện tại, chỉ làm lưới an toàn về sau mỏng hơn; bổ sung sau rẻ.
  file: `app/tests/data-flow-ro-quang-cao.test.tsx`
  severity: medium
  Đề xuất: known-limits

- **Hình dạng 4 (assert âm tính một mình): ca «cờ nhánh tắt → không khoá» có thể qua rỗng (r1)**
  Người dùng thấy gì: Một phép kiểm tự động có thể báo xanh dù không đo gì thật. Số liệu trên trang Ops không bị sai vì chuyện này.
  Căn cứ: Rủi ro nằm ở phép kiểm chứ không ở dữ liệu người dùng; sửa sau rẻ và không gây mất mát.
  file: `pipeline/scripts/nhanh-ro-quang-cao.itest.mjs`
  severity: medium
  Đề xuất: known-limits

- **Hình dạng 4 (âm tính không ghim): chiều đỏ «NHANH LECH NHAN» qua với mọi hỏng hóc, kể cả khi khoá vắng (r1)**
  Người dùng thấy gì: Một phép kiểm tự động không phân biệt được lỗi nhãn với lỗi hỏng hẳn đường đếm. Người dùng không thấy ảnh hưởng.
  Căn cứ: Chỉ làm giảm khả năng chẩn đoán của phép kiểm nội bộ, không mất dữ liệu; có thể để lại và vá khi tiện.
  file: `pipeline/scripts/nhanh-ro-quang-cao.itest.mjs`
  severity: medium
  Đề xuất: known-limits

Cụm ngoài vùng phủ: cluster: n-a (không đo được — không eval nào khai paths, hoặc dưới ngưỡng cụm).

