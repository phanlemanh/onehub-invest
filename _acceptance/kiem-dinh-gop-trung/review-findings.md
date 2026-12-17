# Review findings: kiem-dinh-gop-trung (round 4)

## Trong hợp đồng

## Ngoài hợp đồng — người quyết ở Gate 2

Các lỗi dưới đây nằm ngoài phạm vi đã duyệt ở Cổng Phạm vi và CHƯA qua bác bỏ đối kháng — người quyết, máy không sửa và không chấm thứ máy không được sửa.

- **Khối thước tuần chỉ xử lý ca review_queue vắng; ca bảng có mà rỗng (cloud) vẫn hiện số thẻ 0 như số thật**
  Người dùng thấy gì: Trên Ops bản cloud, nếu bảng thẻ duyệt tồn tại nhưng rỗng, khối thước tuần hiện số thẻ lệch là 0 và «0 / 0» thay vì dấu gạch. Người vận hành có thể hiểu nhầm là tuần đó không có cặp lệch, trong khi máy thu vẫn có thể có thẻ.
  Căn cứ: Hậu quả nhẹ: chỉ là con số hiển thị gây hiểu nhầm ở trang Ops, không mất hay lộ dữ liệu, và số thật vẫn xem được trên máy thu; ca này chỉ xảy ra khi cloud có bảng rỗng nên ghi vào giới hạn đã biết là đủ.
  file: `app/src/lib/ops/quality-gom-mu.ts`
  severity: low
  Đề xuất: known-limits

- **ghiTuan ghi sổ tuần và thẻ duyệt mà không bọc giao dịch: hỏng giữa chừng thì tuần bị coi là đã có, thẻ còn lại không bao giờ được dựng (r3)**
  Người dùng thấy gì: Nếu lượt chạy tuần chết giữa chừng, tuần đó vẫn hiện như đã xong nhưng thiếu một phần thẻ cặp lệch cần duyệt, và không có cảnh báo nào.
  Căn cứ: Hiếm gặp, không mất dữ liệu tin, người vận hành chạy lại tay bằng cờ lặp tuần là khắc phục được.
  file: `agent/src/enrich/gom-mu-s03/ghi.ts`
  severity: medium
  Đề xuất: known-limits

- **Thẻ Gom tin có reviewKind riêng nhưng reviewCategory vẫn xếp vào «Loại khác» trên bảng nhịp và trong ops_audit (r3)**
  Người dùng thấy gì: Thẻ Gom tin được tính chung vào nhóm «Loại khác» trong thống kê nhịp duyệt, nên số đo nhịp riêng của loại thẻ này bị lẫn.
  Căn cứ: Chỉ lệch số thống kê, không ảnh hưởng việc duyệt hay dữ liệu, sửa sau rẻ.
  file: `app/src/lib/ops/review-hang-muc.ts`
  severity: low
  Đề xuất: known-limits

- **ghiTuan không chạy trong giao dịch: lỗi giữa hai lần ghi khiến tuần đó bị coi là xong và mất thẻ vĩnh viễn (r3)**
  Người dùng thấy gì: Nếu lượt tuần hỏng giữa chừng, đêm sau hệ thống coi tuần đã xong và bỏ qua, nên các thẻ cặp lệch thiếu mà không ai biết.
  Căn cứ: Hiếm gặp và không mất dữ liệu tin; chạy lại tay bằng cờ lặp tuần là gỡ được.
  file: `agent/src/enrich/gom-mu-s03/ghi.ts`
  severity: low
  Đề xuất: known-limits

- **Dòng dq_check_results ghi sai model khi đã lùi đường (tu_lui) (r3)**
  Người dùng thấy gì: Khi máy phải lùi sang đường gọi dự phòng, số liệu tuần vẫn ghi tên model của đường chính nên lệch với sổ cuộc gọi cùng lượt.
  Căn cứ: Chỉ sai nhãn model trong số liệu phụ, không đổi kết quả đo hay tiền, sửa sau rẻ.
  file: `agent/src/enrich/gom-mu-s03/luot.ts`
  severity: low
  Đề xuất: known-limits

- **Hình dạng 2 — fixture viết tay theo khuôn bên đọc: thẻ Gom tin E12 dựng evidence đã che SĐT sẵn, nên phép dò SĐT không đo được gì (r3)**
  Người dùng thấy gì: Bài kiểm tra che số điện thoại trên thẻ chưa chứng minh được việc che thật, nên nếu khuôn dữ liệu đổi, lỗi lộ số có thể không bị phát hiện.
  Căn cứ: Hiện chưa có lỗi thật, chỉ là lưới an toàn yếu; bổ sung test sau không đắt.
  file: `app/tests/gom-mu-s03-the.test.tsx`
  severity: medium
  Đề xuất: known-limits

- **Hình dạng 2 — fixture viết tay theo khuôn bên đọc: dòng dq_check_results của E10 chép tay khuôn ghi.ts thay vì đi vòng ghi rồi đọc (r3 · tệp đã đổi)**
  Người dùng thấy gì: Nếu bên ghi đổi tên trường, khối thước tuần có thể hiện số 0 hoặc dấu gạch mà bài kiểm tra vẫn xanh.
  Căn cứ: Chưa có lỗi thật, chỉ là lưới an toàn yếu, thêm test vòng ghi-đọc sau rẻ.
  file: `app/tests/gom-mu-s03-khoi.test.tsx`
  severity: medium
  Đề xuất: known-limits

- **Hình dạng 3 — assert «chuỗi có mặt» thay cho quan hệ: thuMucNhanRieng chỉ được kiểm đuôi đường dẫn, không kiểm «thuộc checkout chính» (r3)**
  Người dùng thấy gì: Bài kiểm tra chưa chứng minh thư mục nhãn riêng được suy từ bản kho chính, nên cách cài sai vẫn có thể lọt.
  Căn cứ: Ảnh hưởng nhỏ, chỉ đường dẫn nhãn nền của máy thu, sửa sau rẻ.
  file: `agent/tests/gom-mu-s03.test.ts`
  severity: medium
  Đề xuất: known-limits

- **Hình dạng 3 — assert «chuỗi có mặt» thay cho quan hệ loại trừ: bộ lọc bảng kiểm chung chỉ được kiểm có chứa 'gt4-gom-mu' (r3 · tệp đã đổi)**
  Người dùng thấy gì: Bài kiểm tra chưa chứng minh dòng thước tuần thật sự không lặp ở bảng kiểm chung.
  Căn cứ: Nếu lặp cũng chỉ hiện thừa một dòng, không mất dữ liệu, sửa sau rẻ.
  file: `app/tests/gom-mu-s03-khoi.test.tsx`
  severity: low
  Đề xuất: known-limits

- **Hình dạng 1 — đo nguồn thay vì đầu ra: E8 grep chữ nút trong tệp .tsx, E10 regex page.tsx thay vì render trang (r3)**
  Người dùng thấy gì: Bài kiểm tra nhãn nút và vùng lỗi đo chữ trong mã nguồn chứ không đo màn hình thật, nên có thể bỏ sót nút không hiện.
  Căn cứ: Ảnh chứng giao diện đã bù một phần; không có lỗi thật được chỉ ra.
  file: `app/tests/gom-mu-s03-the.test.tsx`
  severity: low
  Đề xuất: known-limits

- **Hình dạng 6 — đích đo hardcode: itest E6, E7 rơi về DB chung :5433 của máy tác giả khi thiếu DATABASE_URL (r3)**
  Người dùng thấy gì: Nếu chạy bài kiểm tra này sai cách, nó có thể đo trên kho dữ liệu thật của máy thu thay vì kho thử trống.
  Căn cứ: Chỉ xảy ra khi chạy test ngoài đường chuẩn, không ảnh hưởng người dùng cuối, sửa sau rẻ.
  file: `agent/tests/gom-mu-s03-db.itest.ts`
  severity: low
  Đề xuất: known-limits

Cụm ngoài vùng phủ: cluster: n-a (không đo được — không eval nào khai paths, hoặc dưới ngưỡng cụm).
