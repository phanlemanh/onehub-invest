# Review findings: kiem-dinh-gop-trung (round 3)

## Trong hợp đồng

- **Khối «Gom tin S03 — thước tuần» luôn lỗi trên /ops/quality ở cloud vì truy vấn review_queue mà không kiểm bảng có tồn tại không**
  AC: AC-8
  file: `app/src/lib/ops/quality-gom-mu.ts:20`
  severity: high
  source: conventions
  detail: Câu gomMuSql() có ba truy vấn con đọc `review_queue`. Theo luật 6, review_queue là bảng tầng A (pipeline/sync-cloud.mjs TIER_A_TABLES). Lược đồ cloud không có bảng này, hoặc có thì phải rỗng. Khi bảng vắng, Postgres báo 42P01 ngay lúc lập kế hoạch truy vấn, dù CTE `d` có dòng hay không. Dòng `gt4-gom-mu` của dq_check_results lại được sync lên cloud, vì LOCAL_ONLY_ROWS chỉ loại `s03-moc-ngay`. Kết quả: trên Ops cloud, khối này lúc nào cũng hiện lỗi kèm nút «Thử lại», không bao giờ hiện được số. Kho đã có sẵn cách xử lý cho trường hợp này: `localOnlyTable()` ở lib/ops-queries.ts, hoặc `SELECT to_regclass('review_queue')` như review-cho-ghep.ts, review-dau-trang.ts, review-gan-day.ts; một số chỗ khác bắt mã 42P01 như review-media.ts. Chỗ ghi chú ở ops-queries.ts còn nhắc lại sự cố prod 24/10 do đúng lỗi này. loadGomMu (dòng 54) cần kiểm bảng: thiếu review_queue thì vẫn trả số tuần, còn số thẻ, đã duyệt, cùng căn để null. Test E10 (app/tests/gom-mu-s03-khoi.test.tsx) không có ca nào cho lược đồ thiếu review_queue.
  lý do xếp trong hợp đồng: AC-8 đòi khối hiện mỗi tuần một dòng số khi có dòng gt4-gom-mu; ở cloud khối luôn báo lỗi nên không bao giờ hiện số.

## Ngoài hợp đồng — người quyết ở Gate 2

Các lỗi dưới đây nằm ngoài phạm vi đã duyệt ở Cổng Phạm vi và CHƯA qua bác bỏ đối kháng — người quyết, máy không sửa và không chấm thứ máy không được sửa.

- **ghiTuan ghi sổ tuần và thẻ duyệt mà không bọc giao dịch: hỏng giữa chừng thì tuần bị coi là đã có, thẻ còn lại không bao giờ được dựng**
  Người dùng thấy gì: Nếu lượt chạy tuần chết giữa chừng, tuần đó vẫn hiện như đã xong nhưng thiếu một phần thẻ cặp lệch cần duyệt, và không có cảnh báo nào.
  Căn cứ: Hiếm gặp, không mất dữ liệu tin, người vận hành chạy lại tay bằng cờ lặp tuần là khắc phục được.
  file: `agent/src/enrich/gom-mu-s03/ghi.ts`
  severity: medium
  Đề xuất: known-limits

- **Thẻ Gom tin có reviewKind riêng nhưng reviewCategory vẫn xếp vào «Loại khác» trên bảng nhịp và trong ops_audit**
  Người dùng thấy gì: Thẻ Gom tin được tính chung vào nhóm «Loại khác» trong thống kê nhịp duyệt, nên số đo nhịp riêng của loại thẻ này bị lẫn.
  Căn cứ: Chỉ lệch số thống kê, không ảnh hưởng việc duyệt hay dữ liệu, sửa sau rẻ.
  file: `app/src/lib/ops/review-hang-muc.ts`
  severity: low
  Đề xuất: known-limits

- **ghiTuan không chạy trong giao dịch: lỗi giữa hai lần ghi khiến tuần đó bị coi là xong và mất thẻ vĩnh viễn**
  Người dùng thấy gì: Nếu lượt tuần hỏng giữa chừng, đêm sau hệ thống coi tuần đã xong và bỏ qua, nên các thẻ cặp lệch thiếu mà không ai biết.
  Căn cứ: Hiếm gặp và không mất dữ liệu tin; chạy lại tay bằng cờ lặp tuần là gỡ được.
  file: `agent/src/enrich/gom-mu-s03/ghi.ts`
  severity: low
  Đề xuất: known-limits

- **Dòng dq_check_results ghi sai model khi đã lùi đường (tu_lui)**
  Người dùng thấy gì: Khi máy phải lùi sang đường gọi dự phòng, số liệu tuần vẫn ghi tên model của đường chính nên lệch với sổ cuộc gọi cùng lượt.
  Căn cứ: Chỉ sai nhãn model trong số liệu phụ, không đổi kết quả đo hay tiền, sửa sau rẻ.
  file: `agent/src/enrich/gom-mu-s03/luot.ts`
  severity: low
  Đề xuất: known-limits

- **Hình dạng 2 — fixture viết tay theo khuôn bên đọc: thẻ Gom tin E12 dựng evidence đã che SĐT sẵn, nên phép dò SĐT không đo được gì**
  Người dùng thấy gì: Bài kiểm tra che số điện thoại trên thẻ chưa chứng minh được việc che thật, nên nếu khuôn dữ liệu đổi, lỗi lộ số có thể không bị phát hiện.
  Căn cứ: Hiện chưa có lỗi thật, chỉ là lưới an toàn yếu; bổ sung test sau không đắt.
  file: `app/tests/gom-mu-s03-the.test.tsx`
  severity: medium
  Đề xuất: known-limits

- **Hình dạng 2 — fixture viết tay theo khuôn bên đọc: dòng dq_check_results của E10 chép tay khuôn ghi.ts thay vì đi vòng ghi rồi đọc**
  Người dùng thấy gì: Nếu bên ghi đổi tên trường, khối thước tuần có thể hiện số 0 hoặc dấu gạch mà bài kiểm tra vẫn xanh.
  Căn cứ: Chưa có lỗi thật, chỉ là lưới an toàn yếu, thêm test vòng ghi-đọc sau rẻ.
  file: `app/tests/gom-mu-s03-khoi.test.tsx`
  severity: medium
  Đề xuất: known-limits

- **Hình dạng 3 — assert «chuỗi có mặt» thay cho quan hệ: thuMucNhanRieng chỉ được kiểm đuôi đường dẫn, không kiểm «thuộc checkout chính»**
  Người dùng thấy gì: Bài kiểm tra chưa chứng minh thư mục nhãn riêng được suy từ bản kho chính, nên cách cài sai vẫn có thể lọt.
  Căn cứ: Ảnh hưởng nhỏ, chỉ đường dẫn nhãn nền của máy thu, sửa sau rẻ.
  file: `agent/tests/gom-mu-s03.test.ts`
  severity: medium
  Đề xuất: known-limits

- **Hình dạng 3 — assert «chuỗi có mặt» thay cho quan hệ loại trừ: bộ lọc bảng kiểm chung chỉ được kiểm có chứa 'gt4-gom-mu'**
  Người dùng thấy gì: Bài kiểm tra chưa chứng minh dòng thước tuần thật sự không lặp ở bảng kiểm chung.
  Căn cứ: Nếu lặp cũng chỉ hiện thừa một dòng, không mất dữ liệu, sửa sau rẻ.
  file: `app/tests/gom-mu-s03-khoi.test.tsx`
  severity: low
  Đề xuất: known-limits

- **Hình dạng 1 — đo nguồn thay vì đầu ra: E8 grep chữ nút trong tệp .tsx, E10 regex page.tsx thay vì render trang**
  Người dùng thấy gì: Bài kiểm tra nhãn nút và vùng lỗi đo chữ trong mã nguồn chứ không đo màn hình thật, nên có thể bỏ sót nút không hiện.
  Căn cứ: Ảnh chứng giao diện đã bù một phần; không có lỗi thật được chỉ ra.
  file: `app/tests/gom-mu-s03-the.test.tsx`
  severity: low
  Đề xuất: known-limits

- **Hình dạng 6 — đích đo hardcode: itest E6, E7 rơi về DB chung :5433 của máy tác giả khi thiếu DATABASE_URL**
  Người dùng thấy gì: Nếu chạy bài kiểm tra này sai cách, nó có thể đo trên kho dữ liệu thật của máy thu thay vì kho thử trống.
  Căn cứ: Chỉ xảy ra khi chạy test ngoài đường chuẩn, không ảnh hưởng người dùng cuối, sửa sau rẻ.
  file: `agent/tests/gom-mu-s03-db.itest.ts`
  severity: low
  Đề xuất: known-limits

Cụm ngoài vùng phủ: cluster: n-a (không đo được — không eval nào khai paths, hoặc dưới ngưỡng cụm).
