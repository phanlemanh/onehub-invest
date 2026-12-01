# Review findings: thuoc-dang-den-invest-theo-nguon

## Trong hợp đồng

none

## Ngoài hợp đồng — người quyết ở Gate 2

Các lỗi dưới đây nằm ngoài phạm vi đã duyệt ở Cổng Phạm vi và CHƯA qua bác bỏ đối kháng — người quyết, máy không sửa và không chấm thứ máy không được sửa.

- **Tệp SQL mới lệch quy ước đặt tên và đánh số của pipeline/sql**
  Người dùng thấy gì: Không ảnh hưởng số đo hay cổng người dùng. Chỉ khiến người bảo trì có thể tưởng câu truy vấn này là một bước của lượt chạy đêm.
  Căn cứ: Nhẹ: không ai dùng cổng thấy gì, chỉ gây hiểu nhầm cho người đọc kho, và đổi tên lúc nào cũng được.
  file: `pipeline/sql/460_thuoc-do-tre.sql`
  severity: low
  Đề xuất: known-limits

- **Hình dạng 5 (tuyên quét lớp nhưng có ô rỗng): ô OFFER_HIDDEN_SOURCES của ma trận E3 không đo điều kiện nguồn ẩn**
  Người dùng thấy gì: Phép kiểm tự động chưa bắt được trường hợp ai đó bỏ điều kiện nguồn ẩn khỏi lệnh đo. Số đo hôm nay vẫn đúng, nhưng sau này sửa sai chỗ đó có thể không bị báo đỏ.
  Căn cứ: Số đo hiện đúng và không mất dữ liệu; rủi ro chỉ là một lỗi tương lai lọt qua, bổ sung ca thử sau không tốn nhiều.
  file: `scripts/thuoc-dang-den-invest.db.test.mjs`
  severity: medium
  Đề xuất: known-limits

- **Hình dạng 2 (đáp án rút bằng chính bộ đọc, không đi vòng từ nguồn ghi): hằng số VISIBLE không được kiểm độc lập**
  Người dùng thấy gì: Phép kiểm ngưỡng giá dùng chính cách đọc của lệnh để tự so, nên nếu cách đọc sai thì kiểm vẫn xanh. Hiện chưa có dấu hiệu số đo sai.
  Căn cứ: Rủi ro là lệnh đo lệch ngưỡng với cổng Invest mà không ai biết; không mất dữ liệu và sửa sau chỉ cần thêm một phép so độc lập.
  file: `scripts/thuoc-dang-den-invest.db.test.mjs`
  severity: medium
  Đề xuất: known-limits

- **Hình dạng 4 (chiều đỏ không ghim thông điệp): E4 chấp nhận «dở ngày không tính» HOẶC «hôm nay»**
  Người dùng thấy gì: Phép kiểm cho ngày dở dang chấp nhận hai cách ghi nhãn thay vì đúng một. Kết quả và mã thoát của lệnh vẫn được kiểm đúng.
  Căn cứ: Rất nhẹ: người dùng không thấy khác biệt, phần quan trọng là mã thoát đã được kiểm, sửa tốn công hơn lợi ích.
  file: `scripts/thuoc-dang-den-invest.test.mjs`
  severity: low
  Đề xuất: wont-fix

## Chưa adversarial-verify (refuter chết)

none

Cụm ngoài vùng phủ: cluster: n-a (không đo được — không eval nào khai paths, hoặc dưới ngưỡng cụm).
