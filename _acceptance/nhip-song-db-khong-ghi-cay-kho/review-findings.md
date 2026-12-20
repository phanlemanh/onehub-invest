# Review findings: nhip-song-db-khong-ghi-cay-kho (round 2)

## Trong hợp đồng

Không có finding nào map được vào AC.

## Ngoài hợp đồng — người quyết ở Gate 2

Các lỗi dưới đây nằm ngoài phạm vi đã duyệt ở Cổng Phạm vi và CHƯA qua bác bỏ đối kháng — người quyết, máy không sửa và không chấm thứ máy không được sửa.

- **Phạm vi nới sau khi hồ sơ đã niêm (gate 1) mà contract không sửa: đổi đường đẩy facts lên cloud và thêm E4 gắn vào AC-3, trong khi chữ AC-3 không nói gì về aiCalls**
  Người dùng thấy gì: Một thay đổi ở đường đẩy số liệu sức khoẻ lên trang vận hành nằm ngoài những gì hồ sơ đã ký nói tới, nên chữ ký có thể phủ cả phần chưa ai duyệt riêng.
  Căn cứ: Hậu quả nhẹ vì chỉ đổi cách tính mốc thời gian cho một khối số liệu và có test, ghi lại là đủ; dựng lại hồ sơ sau rẻ nhưng không đổi hành vi người dùng thấy.
  file: `_acceptance/nhip-song-db-khong-ghi-cay-kho/evals.yaml`
  severity: medium
  Đề xuất: known-limits

- **Chốt kiểm ném lỗi ngay khi nạp module ai-calls.mjs: một lỗi ở khối aiCalls làm chết cả lượt push-ops-facts thay vì chỉ khối ấy ghi error**
  Người dùng thấy gì: Nếu sau này ai đó sửa câu truy vấn lệch bản chép, toàn bộ lượt đẩy số liệu lên trang vận hành sẽ dừng thay vì chỉ một khối báo «không đo được».
  Căn cứ: Hiện chưa xảy ra và test bắt được; nếu xảy ra thì trang vận hành chỉ cũ đi tạm thời, không mất dữ liệu, và sửa sau rất rẻ.
  file: `pipeline/lib/ai-calls.mjs`
  severity: low
  Đề xuất: known-limits

- **Bản có mốc của AI_CALLS_SQL chỉ chặn đầu dưới cửa sổ, không chặn đầu trên ở mốc**
  Người dùng thấy gì: Khi chụp số liệu cuộc gọi AI theo một mốc giờ cố định, số có thể còn tính cả cuộc gọi xảy ra sau mốc, nên hai lần chụp cùng mốc có thể lệch nhau chút ít.
  Căn cứ: Chỉ ảnh hưởng độ chính xác của phép chụp theo mốc trên máy có agent ghi liên tục, không mất dữ liệu; vận hành thường ngày dùng giờ hiện tại nên không bị ảnh hưởng.
  file: `pipeline/lib/ai-calls.mjs`
  severity: low
  Đề xuất: known-limits

- **Hình dạng 4 (thông điệp đỏ không được ghim): chiều đỏ của E4 hứa thông điệp «bản có mốc không được còn now()» nhưng thứ tự assert làm thông điệp đó không bao giờ hiện**
  Người dùng thấy gì: Khi bài kiểm tra này đỏ, dòng báo lỗi sẽ chung chung hơn lời mô tả trong hồ sơ, nhưng bài kiểm tra vẫn đỏ đúng lúc.
  Căn cứ: Chỉ làm người đọc lỗi mất thêm chút thời gian chẩn đoán, không ảnh hưởng người dùng hay dữ liệu, nên không đáng mở việc.
  file: `pipeline/lib/ai-calls.test.mjs`
  severity: low
  Đề xuất: wont-fix

Cụm ngoài vùng phủ: cluster: n-a (không đo được — không eval nào khai paths, hoặc dưới ngưỡng cụm).
