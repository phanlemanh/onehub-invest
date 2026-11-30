## Trong hợp đồng

Không có finding nào map được vào AC.

## Ngoài hợp đồng — người quyết ở Gate 2

Các lỗi dưới đây nằm ngoài phạm vi đã duyệt ở Cổng Phạm vi và CHƯA qua bác bỏ đối kháng — người quyết, máy không sửa và không chấm thứ máy không được sửa.

- **Kiểm s03-phuong-trai-du-an ghi detail dạng JSON nhưng dq-labels.ts không có bộ đọc, nên /ops/quality hiện «(chưa diễn giải)»**
  Người dùng thấy gì: Trên trang Chất lượng của Ops, dòng kiểm mới có tên đúng nhưng phần chi tiết hiện «(chưa diễn giải)» hoặc dữ liệu thô. Người vận hành vẫn thấy kiểm đạt hay không, nhưng khó đọc số tin còn sai và số tin đã sửa theo từng cách.
  Căn cứ: Chỉ ảnh hưởng chữ hiển thị cho người vận hành nội bộ, không làm sai hay mất dữ liệu, và sửa sau rất rẻ nên có thể ghi lại rồi ship.
  file: `app/src/lib/dq-labels.ts`
  severity: medium
  Đề xuất: known-limits

- **A deleted area stored in the label's goc makes resolve_offer_fields (and the transform) fail on the FK**
  Người dùng thấy gì: Nếu một khu vực gốc đã bị dọn khỏi danh mục sau khi tin được sửa, lần xử lý khu vực kế tiếp có thể dừng giữa chừng và kéo theo bước chuyển đổi dữ liệu dừng theo. Cả cách lùi cũng có thể hỏng vì cùng nguyên nhân.
  Căn cứ: Hậu quả nặng vì làm đứng cả đường nạp dữ liệu, nhưng chỉ xảy ra khi có thao tác dọn khu vực xen vào và dữ liệu không bị mất; nên mở việc riêng để vá.
  file: `db/migrations/143_phuong_khong_trai_du_an.sql`
  severity: medium
  Đề xuất: new-contract

- **Hình dạng 1 — Đo chỉ dẫn thay vì đầu ra: thứ tự «hàm mới chạy trước 102» được đo bằng vị trí chuỗi trong pg_get_functiondef, không đo tác động**
  Người dùng thấy gì: Bài kiểm kiểm thứ tự xử lý bằng cách đọc chữ trong hàm chứ không bằng kết quả trên dữ liệu. Nếu ai đổi cách viết mà kết quả vẫn đúng thì bài kiểm báo đỏ oan, còn đổi thứ tự theo cách khác thì có thể lọt.
  Căn cứ: Chỉ làm bài kiểm kém chắc chắn hơn, người dùng cuối không bị ảnh hưởng, và các ca khác của hàng vẫn đo kết quả thật.
  file: `pipeline/scripts/phuong-khong-trai-du-an.test.mjs`
  severity: medium
  Đề xuất: known-limits

- **Hình dạng 2 — Fixture viết tay đúng khuôn bên đọc: phát biểu kế thừa chèn tay khớp đúng bộ lọc CTE `k` của 143, writer không sinh được dạng này**
  Người dùng thấy gì: Các ca thử tin có hai phường kế thừa dùng dữ liệu dựng tay, chưa chứng minh được bằng dữ liệu do công cụ thật sinh ra. Nếu công cụ thật ghi khác đi thì bài kiểm vẫn xanh dù tin thật có thể xử lý sai.
  Căn cứ: Rủi ro chỉ khi công cụ ghi đổi dạng trong tương lai và công cụ hiện chưa tạo được ca này; không mất dữ liệu và chỉ ảnh hưởng độ tin cậy của bài kiểm.
  file: `pipeline/scripts/phuong-khong-trai-du-an.test.mjs`
  severity: medium
  Đề xuất: known-limits

Cụm ngoài vùng phủ: cluster: n-a (không đo được — không eval nào khai paths, hoặc dưới ngưỡng cụm).
