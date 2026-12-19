# Review findings: khuon-tra-loi-cong-anh (round 2)

## Trong hợp đồng

(không có)

## Ngoài hợp đồng — người quyết ở Gate 2

Các lỗi dưới đây nằm ngoài phạm vi đã duyệt ở Cổng Phạm vi và CHƯA qua bác bỏ đối kháng — người quyết, máy không sửa và không chấm thứ máy không được sửa.

- **docJson vẫn trả object ảnh sạch khi khối JSON hỏng có khoá không bọc nháy kép, nên cổng ảnh vẫn ra cong_khai**
  Người dùng thấy gì: Nếu model trả một khối hỏng viết kiểu khoá không có nháy kép kèm một mẫu ảnh sạch, ảnh giấy tờ vẫn có thể bị đưa lên công khai. Chỉ xảy ra với dạng lời trả hiếm nhưng hậu quả là lộ ảnh giấy tờ.
  Căn cứ: Hậu quả nặng nếu xảy ra vì ảnh giấy tờ lên công khai và người dùng không tự gỡ kịp, nhưng dạng lời trả này hiếm và sửa sau rẻ vì chỉ mở rộng cách nhận khối hỏng.
  file: `agent/src/agents/cong-anh.ts`
  severity: medium
  Đề xuất: new-contract

- **docJson: a malformed block with a flag set, written without a double-quoted key, is skipped and the clean object next to it is still returned (the gate opens)**
  Người dùng thấy gì: Khi model trả khối hỏng dùng nháy đơn hoặc khoá trần cạnh một mẫu ảnh sạch, ảnh model đã đánh dấu là giấy tờ vẫn có thể ra công khai. Cùng một lỗ hổng với mục trên.
  Căn cứ: Cùng rủi ro lộ ảnh giấy tờ như mục trên, hiếm gặp và nên gộp sửa một lần trong một hợp đồng riêng.
  file: `agent/src/agents/cong-anh.ts`
  severity: low
  Đề xuất: new-contract

- **Hình dạng 2 (fixture viết tay đúng khuôn bên đọc) kèm hình dạng 3 (chỉ kiểm chuỗi có mặt): mẫu ảnh sạch của AC5-AC-2 viết tay, không rút từ câu hỏi CAU_HOI_CONG**
  Người dùng thấy gì: Nếu sau này ai đổi tên trường trong câu hỏi gửi model mà quên sửa phía đọc, bài kiểm tra vẫn xanh. Chỉ lộ ra ở số đo lô thử thật, lúc đó tỉ lệ tin lỗi tăng.
  Căn cứ: Không làm mất hay lộ dữ liệu, chỉ làm số đo xấu đi và phát hiện được ở lô thử; Mạnh đã chấp nhận giới hạn này.
  file: `pipeline/lib/anh-cong-khai-khuon.test.mjs`
  severity: medium
  Đề xuất: known-limits

- **Hình dạng 5 (tuyên bố quét cả lớp nhưng chỉ có vài ca rời): «ma trận cờ × quote» của AC5-AC-1 thiếu ô so với tích đầy đủ, và số ô không khớp với khai trong evals**
  Người dùng thấy gì: Bài kiểm tra tự gọi là ma trận đầy đủ nhưng chỉ phủ các ca chọn tay. Người dùng không thấy khác biệt nào ở sản phẩm.
  Căn cứ: Mức độ thấp, không ảnh hưởng dữ liệu hay người dùng, chỉ lệch cách mô tả; sửa tên hay bổ sung ca là việc nhỏ có thể làm lúc khác.
  file: `pipeline/lib/anh-cong-khai-khuon.test.mjs`
  severity: low
  Đề xuất: wont-fix

Cụm ngoài vùng phủ: cluster: n-a (không đo được — không eval nào khai paths, hoặc dưới ngưỡng cụm).

