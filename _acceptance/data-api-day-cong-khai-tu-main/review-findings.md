# Review findings: data-api-day-cong-khai-tu-main (round 1)

## Trong hợp đồng

(không có)

## Ngoài hợp đồng — người quyết ở Gate 2

Các lỗi dưới đây nằm ngoài phạm vi đã duyệt ở Cổng Phạm vi và CHƯA qua bác bỏ đối kháng — người quyết, máy không sửa và không chấm thứ máy không được sửa.

- **Probe E14 của PB36 (lich-su.mjs) nay đo origin/main, không đo nhánh: đỏ trên chính nhánh xếp chồng này cho tới khi PB36 gộp**
  Người dùng thấy gì: Phép kiểm lịch sử của hồ sơ đổi tên kho công khai sẽ báo đỏ giả khi chạy trên nhánh này trước khi bản đổi tên được gộp. Người chấm có thể hiểu nhầm là kho công khai còn tên cũ.
  Căn cứ: Chỉ là số đỏ giả ở khâu chấm, không ảnh hưởng dữ liệu hay người dùng, và tự hết sau khi bản đổi tên gộp vào main.
  file: `_acceptance/data-api-doi-ten-vnre/probes/lich-su.mjs`
  severity: medium
  Đề xuất: known-limits

- **PB39 làm hỏng probe E14 của PB36 (lich-su.mjs): chạy khô nay dựng cây từ origin/main nên đỏ trên nhánh này**
  Người dùng thấy gì: Lượt chấm lại hồ sơ đổi tên kho công khai chạy từ nhánh này sẽ ra đỏ, và sau khi gộp thì phép kiểm chỉ đo bản main chứ không đo thay đổi đang xét.
  Căn cứ: Hậu quả nằm ở quy trình chấm, không chạm người dùng cuối; tự mất khi bản đổi tên gộp, nên ghi lại là đủ.
  file: `_acceptance/data-api-doi-ten-vnre/probes/lich-su.mjs`
  severity: medium
  Đề xuất: known-limits

- **Hình dạng 6 (đo cây khác cây đang kiểm): probe lịch sử E14 của PB36 nay đo origin/main thay vì cây của nhánh**
  Người dùng thấy gì: Kết quả xanh hay đỏ của phép kiểm lịch sử kho công khai không còn nói gì về bản đổi tên đang chấm cho tới khi bản đó gộp.
  Căn cứ: Chỉ làm sai nghĩa một bằng chứng chấm tạm thời, không mất dữ liệu; người chấm tránh được bằng cách chấm sau khi gộp hoặc ghi chú rõ.
  file: `_acceptance/data-api-doi-ten-vnre/probes/lich-su.mjs`
  severity: high
  Đề xuất: known-limits

- **Hình dạng 3 (chỉ đo chuỗi có mặt, trong khi lời hứa là quan hệ chuỗi thuộc ca AC-1): probe bản PB36 grep cả log**
  Người dùng thấy gì: Phép kiểm xác nhận bản cũ bị bắt có thể qua nhầm nếu ca khác cũng in cùng dòng báo lỗi, nên bằng chứng yếu hơn lời hứa. Người dùng cuối không thấy gì khác.
  Căn cứ: Chỉ làm bằng chứng nghiệm thu lỏng hơn một chút, không ảnh hưởng việc đẩy mã công khai, và hiện bản cũ vẫn đỏ đúng chỗ.
  file: `_acceptance/data-api-day-cong-khai-tu-main/probes/ban-cu-do.sh`
  severity: medium
  Đề xuất: known-limits

- **Hình dạng 4 (khẳng định âm tính một mình): rào «không ghi vào kho thật» không có đối chứng dương và hẹp hơn lời hứa**
  Người dùng thấy gì: Rào bảo đảm lượt thử không ghi vào kho thật chỉ soi một phần các ghi chép, nên một lần ghi lọt ngoài phần đó có thể không bị phát hiện.
  Căn cứ: Rủi ro thấp và chỉ xảy ra trong lượt thử cục bộ, không chạm kho công khai hay dữ liệu người dùng; thêm đối chứng sau cũng không đắt.
  file: `scripts/sync-public-nguon-main.test.mjs`
  severity: low
  Đề xuất: known-limits

⚠ Cụm ngoài vùng phủ: 3/5 lỗi rơi vào file không bộ đo nào phủ (_acceptance/data-api-doi-ten-vnre/probes/lich-su.mjs) — dừng và quyết: mở rộng hợp đồng hay rút phạm vi.
