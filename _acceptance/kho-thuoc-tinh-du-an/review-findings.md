# Review findings: kho-thuoc-tinh-du-an (round 1)

## Trong hợp đồng

- **lui-162.sql không rút phát biểu Building.latitude/longitude/street_raw/street_number mà 162 mới cho ghi, nên sau khi lùi vẫn còn dòng sống trái luật 131**
  AC: AC-9
  file: `_acceptance/kho-thuoc-tinh-du-an/ap-may-thu/lui-162.sql:19`
  severity: medium
  source: bugs
  detail: Migration 162 (db/migrations/162_kho_thuoc_tinh_du_an.sql, khối 3) mở thêm cho resource Building các trường cũ `street_raw`, `street_number`, `latitude`, `longitude`. Luật 131 trước đó chỉ cho Building ghi `builder_name` và `area_id`. Câu rút ở lui-162.sql dòng 19–20 chỉ bắt `resource_name IN ('Subdivision','Complex')`, 21 trường MỚI và `rule_id = 'ke-thua-chu-dau-tu'`. Bốn trường cũ kể trên không nằm trong danh sách đó, nên phát biểu Building mang các trường này ghi sau khi áp 162 vẫn sống sau khi lùi. Trong khi đó trigger 082 đã được dựng lại thân 131, và thân này từ chối đúng các ô ấy. Khối DO cuối (dòng 88–93) cũng không đếm các dòng này, vì cả bốn trường đều có trong CHECK cũ. Không có gì báo lỗi: lùi xong là im lặng để lại dữ liệu mà lược đồ đã lùi coi là không hợp lệ. Bộ kiểm đêm cũng không bắt được, vì `kiemTruongNut` trong pipeline/dq-enum-vocab.mjs chỉ chạy khi còn `v_node_attributes`, mà lui đã DROP view này. Điều đó trái với lời hồ sơ áp mục 4 «Đã có dòng nút hay trường mới: rút các dòng ấy». Probe ap-thu-ban-chep.sh không lộ ra lỗ này, vì nó chỉ cấy một dòng Subdivision. Sửa: thêm vào điều kiện rút `OR (resource_name = 'Building' AND field IN ('street_raw','street_number','latitude','longitude'))`.
  rationale: AC-9 đòi cách lùi đưa lược đồ về như trước kể cả khi đã có dòng mới ghi (được rút); bỏ sót các dòng Building này làm lùi để lại dữ liệu trái luật cũ.

## Ngoài hợp đồng — người quyết ở Gate 2

Các lỗi dưới đây nằm ngoài phạm vi đã duyệt ở Cổng Phạm vi và CHƯA qua bác bỏ đối kháng — người quyết, máy không sửa và không chấm thứ máy không được sửa.

- **Hai dòng kiểm mới trong dq_check_results không có chữ diễn giải trên /ops/quality (dq-labels.ts không được cập nhật)**
  Người dùng thấy gì: Trên trang chất lượng của Ops, hai dòng kiểm mới về thuộc tính dự án hiện chữ «chưa diễn giải» kèm mã thô thay vì câu tiếng Việt dễ đọc. Số liệu vẫn đúng, chỉ khó đọc.
  Căn cứ: Chỉ ảnh hưởng chữ hiển thị cho đội vận hành, không mất hay sai dữ liệu, và bổ sung nhãn sau rất rẻ.
  file: `pipeline/dq-enum-vocab.mjs`
  severity: medium
  Đề xuất: known-limits

- **Hình dạng 4 (assertion âm tính một mình, không ghim thông điệp): ca «KTT-AC-2 khoá nút sai dạng hay nút không có» chấp nhận bất kỳ lỗi nào**
  Người dùng thấy gì: Một ca kiểm tự động về khoá nút sai dạng chỉ cần có lỗi bất kỳ là xanh, nên nếu sau này lỗi đổi sang nguyên nhân khác thì bộ kiểm có thể không phát hiện. Tính năng cho người dùng vẫn hoạt động đúng.
  Căn cứ: Không ảnh hưởng dữ liệu hay người dùng hiện tại, chỉ làm lưới an toàn về sau lỏng hơn, có thể siết lại bất cứ lúc nào.
  file: `pipeline/scripts/kho-thuoc-tinh-du-an.test.mjs`
  severity: medium
  Đề xuất: known-limits

- **Hình dạng 2 (fixture đúng khuôn bên đọc, không đi vòng về nguồn): phép «DD 2.1 có field» đọc bản trích tay khớp đúng 19 field đang kiểm**
  Người dùng thấy gì: Việc đối chiếu tên trường với chuẩn RESO dựa trên một bản trích sẵn trong hồ sơ, không so lại với tệp chuẩn gốc, nên nếu bản trích sai thì kiểm tự động vẫn xanh. Người dùng không thấy khác biệt.
  Căn cứ: Rủi ro chỉ là tên trường chuẩn bị lệch nhẹ, không mất dữ liệu, và có thể đối chiếu lại với tệp gốc sau.
  file: `pipeline/scripts/kho-thuoc-tinh-du-an.test.mjs`
  severity: medium
  Đề xuất: known-limits

Cụm ngoài vùng phủ: cluster: n-a (không đo được — không eval nào khai paths, hoặc dưới ngưỡng cụm).
