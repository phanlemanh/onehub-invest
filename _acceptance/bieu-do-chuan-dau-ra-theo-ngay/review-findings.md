# Review findings: bieu-do-chuan-dau-ra-theo-ngay (round 2)

## Trong hợp đồng

- **Mức chưa ai duyệt in như mức đã duyệt ở dòng thước phụ và ở nhãn ngày** — `app/src/lib/so-thu-theo-ngay.ts:147` · low · AC: AC-2
  chuDo() chỉ xét m.limit === null, không xét verdict «chua-khai» (mức có số mà thiếu `approved`). Vì vậy câu chữ của `phu` (dòng dưới tiêu đề hình «đủ») và của chuO (nhãn ngày) in «mức từ N» y như mức đã duyệt. NhanNgay ở so-thu-hinh.tsx cũng in «mức từ» thẳng từ d.du.limit, không xét verdict. Chỉ thước chính và trần đi qua chuMuc nên có chữ «đang chờ duyệt».  Đã chạy thử bằng fixture của hồ sơ, bỏ `approved` ở thước regions_36h của S06: phu = «vùng có tin trong 36 giờ 5, mức từ 5», nhãn ngày ghi đúng câu ấy, trong khi huy hiệu đầu nguồn ghi «Chưa khai chuẩn: đủ». Người xem thấy có mức mà lại báo chưa khai, và không chỗ nào nói mức đang chờ duyệt.  AC-2 đòi mức chưa ghi ai duyệt thì nói đúng tình trạng ấy bằng chữ. Ca BT34-AC-2/ba-dang chỉ thử S01 (một thước) và chỉ tìm chữ ở phần đầu hình, nên không bắt được. Hôm nay mọi mức trong muc-chuan.json đều có `approved`, nên lỗi chỉ hiện khi thêm một mức chờ duyệt.
- **Hình dạng 5 (tuyên quét lớp, chỉ có điểm-case): ca «mọi thước trong khuôn C2 có nhãn» bỏ sót đúng tên completeness.limit, và tên ấy đang in thô ra màn** — `app/tests/so-thu-theo-ngay.test.tsx:292` · medium · AC: AC-4
  evals.yaml E4 hứa «Mọi tên thước, tên kênh có trong khuôn C2 đều có nhãn». Tập kiểm ở dòng 291-293 là tên từ một lượt nhieuNgay(HOM_NAY, 1) cộng bảy tên gõ tay (scan.limit, tail.limit, seller.limit, watchdog.limit, ...), chốt bằng ngưỡng ten.size >= 18. Tập này không được suy từ danh sách thước mà scripts/chuan-dau-ra/xet.mjs phát ra, và thiếu completeness.limit. xetDu (xet.mjs dòng 161-162) phát {measure: "completeness.limit", key: null} khi nguồn không có mức lẫn số đo. Đã chạy thử: lib.tenThuoc("completeness.limit") trả nguyên «completeness.limit». Dòng của một nguồn mới dựng bằng chính xetDu(undefined, []) cho nhãn ngày «completeness.limit không có số, chưa có mức». Thêm tên này vào tập ở dòng 292 thì assert dòng 294 đỏ ngay. Fixture cũng che ca này: nhánh default của soDo (app/tests/fixtures/so-thu-dong.mjs) luôn cấp một thước giả thuoc_la_s18, nên ca «nguồn mới S18» không bao giờ đi qua dạng key null của bên ghi.

## Ngoài hợp đồng — người quyết ở Gate 2

Các lỗi dưới đây nằm ngoài phạm vi đã duyệt ở Cổng Phạm vi và CHƯA qua bác bỏ đối kháng — người quyết, máy không sửa và không chấm thứ máy không được sửa.

- **E9 và E10 khai thiếu paths: sửa bộ chạy hay dữ liệu giả của phép đo không làm bằng chứng cũ đi**
  Người dùng thấy gì: Sau này nếu cách dựng bản chạy thử hay dữ liệu thử đổi, bằng chứng về hai màn hình vẫn được coi là còn đúng và không được đo lại. Người vận hành hôm nay chưa thấy gì sai.
  Căn cứ: Không chạm dữ liệu hay màn hình người dùng, chỉ làm yếu độ tin của bằng chứng về sau và bổ sung sau tốn ít công.
  file: `_acceptance/bieu-do-chuan-dau-ra-theo-ngay/evals.yaml`
  severity: medium
  Đề xuất: known-limits

- **docSoNgay biến trường thiếu hay sai kiểu thành 0, nên dòng JSON hỏng một phần hiện «0, không có lượt nào»**
  Người dùng thấy gì: Nếu một ngày nào đó số đo được lưu thiếu một phần, màn hình có thể báo đỏ rằng hôm đó thu được 0 và không có lượt nào, trong khi thật ra là không đọc được. Với dữ liệu đang lưu hiện nay điều này chưa xảy ra.
  Căn cứ: Hậu quả là báo động nhầm chứ không mất hay lộ dữ liệu, chỉ xảy ra khi dữ liệu lưu bị hỏng một phần hoặc đổi khuôn.
  file: `app/src/lib/so-thu-theo-ngay.ts`
  severity: low
  Đề xuất: known-limits

- **Ghi chú S02 viết cứng mã nguồn và không có liên kết, lệch với khuôn sẵn có của trang Thu thập**
  Người dùng thấy gì: Người vận hành thấy câu chỉ sang trang Chất lượng nhưng không bấm vào được, phải tự mở từ menu. Nếu sau này có thêm nguồn chỉ dùng hiệu chuẩn, câu ghi chú vẫn chỉ nhắc S02.
  Căn cứ: Phiền nhẹ, người dùng tự đi được qua menu, không lộ số liệu và sửa sau rẻ.
  file: `app/src/components/ops/collections/so-thu-theo-ngay.tsx`
  severity: low
  Đề xuất: known-limits

- **Mô tả khối ghi «không nguồn nào lệch» cả khi có nguồn không đọc được dòng đo mới nhất**
  Người dùng thấy gì: Đầu khối có thể ghi không nguồn nào lệch trong khi có một nguồn không đọc được số đo mới nhất. Người chỉ đọc câu tóm tắt có thể tưởng mọi thứ ổn, dù nhãn riêng của nguồn đó vẫn báo không đọc được.
  Căn cứ: Chỉ xảy ra khi dòng đo bị hỏng, nhãn của nguồn vẫn cảnh báo đúng, không mất dữ liệu và sửa sau rẻ.
  file: `app/src/components/ops/collections/so-thu-theo-ngay.tsx`
  severity: low
  Đề xuất: known-limits

- **Hình dạng 2 (fixture viết tay, không phải đầu ra của bên ghi): 16 ca kết luận × ô ép verdict lên số của dòng «đạt», tạo dòng C2 không bao giờ ghi**
  Người dùng thấy gì: Chữ hiện cho ngày không đo được hay chưa khai chuẩn mới được thử trên số liệu không có thật, nên nếu chữ đó sai với số liệu thật thì bộ thử không báo.
  Căn cứ: Chỉ là độ phủ kiểm thử, chưa thấy người dùng gặp lỗi, không chạm dữ liệu.
  file: `app/tests/so-thu-theo-ngay.test.tsx`
  severity: medium
  Đề xuất: known-limits

- **Hình dạng 5 (tuyên «từng điểm», chỉ đo tập biết trước): doiChieu bỏ qua im lặng đường «đủ» của nguồn hay thước ngoài bảng THUOC, và không thấy điểm thừa trên đường**
  Người dùng thấy gì: Với nguồn mới hoặc số đo đổi tên, phép đối chiếu có thể báo khớp dù đường trên hình chưa hề được so với số đã lưu. Nếu đường đó vẽ sai, người vận hành sẽ không được cảnh báo trước.
  Căn cứ: Chưa thấy số nào hiện sai, nhưng lời cam kết từng điểm trùng khớp yếu hơn với nguồn thêm về sau; người ký có thể muốn siết trước khi dựa vào phép đo trên máy thu.
  file: `app/tests/fixtures/so-thu-doi-chieu.ts`
  severity: medium
  Đề xuất: known-limits

- **Hình dạng 3 (chỉ assert chuỗi có mặt, lời hứa là quan hệ): vị trí đường kẻ «trần» trên trục không được đo, chỉ so chữ nhãn**
  Người dùng thấy gì: Nếu sau này đường trần bị kẻ sai độ cao mà chữ vẫn đúng, bộ thử không phát hiện và người xem có thể so cột với một đường lệch.
  Căn cứ: Hiện chưa có lỗi nhìn thấy, chỉ thiếu lớp phòng hồi quy và thêm sau rất rẻ.
  file: `app/tests/so-thu-theo-ngay.test.tsx`
  severity: low
  Đề xuất: known-limits

Cụm ngoài vùng phủ: cluster: n-a (không đo được — không eval nào khai paths, hoặc dưới ngưỡng cụm).
