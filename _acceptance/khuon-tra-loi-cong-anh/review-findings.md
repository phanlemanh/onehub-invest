# Review findings: khuon-tra-loi-cong-anh (round 1)

## Trong hợp đồng

(không có)

## Ngoài hợp đồng — người quyết ở Gate 2

Các lỗi dưới đây nằm ngoài phạm vi đã duyệt ở Cổng Phạm vi và CHƯA qua bác bỏ đối kháng — người quyết, máy không sửa và không chấm thứ máy không được sửa.

- **docJson bỏ qua object thứ hai không parse được, trả object ảnh sạch → cổng ảnh mở (cong_khai) trong ca mà bộ bóc cũ đóng**
  Người dùng thấy gì: Khi model nhắc lại mẫu ảnh sạch rồi trả kết luận «có giấy tờ» nhưng viết sai cú pháp một chút (ví dụ thừa dấu phẩy), hệ thống lại coi ảnh là sạch và cho ảnh giấy tờ lên công khai.
  Căn cứ: Hậu quả nặng nếu xảy ra vì ảnh giấy tờ có thể lên công khai và người dùng không tự gỡ được, nhưng ca hiếm và sửa còn rẻ nên nên mở một việc riêng thay vì bỏ qua.
  file: `agent/src/agents/cong-anh.ts`
  severity: medium
  Đề xuất: new-contract

- **Hình dạng 2 — Fixture VIẾT TAY đúng khuôn bên đọc: object mẫu AC-2 không rút từ dòng dạy của CAU_HOI_CONG**
  Người dùng thấy gì: Nếu sau này ai đó đổi tên khoá trong câu hỏi gửi model mà quên sửa bộ đọc, bài kiểm tra vẫn xanh nhưng ở thực tế mọi ảnh sẽ bị coi là lỗi model và tỉ lệ tin có ảnh công khai tụt xuống.
  Căn cứ: Không ảnh hưởng người dùng ở trạng thái hiện tại, chỉ là lưới an toàn còn hở cho lần sửa sau, và lỗi nếu xảy ra sẽ lộ ra ở số đo lô thử nên có thể ghi nhận và chấp nhận.
  file: `pipeline/lib/anh-cong-khai-khuon.test.mjs`
  severity: medium
  Đề xuất: known-limits

Cụm ngoài vùng phủ: cluster: n-a (không đo được — không eval nào khai paths, hoặc dưới ngưỡng cụm).
