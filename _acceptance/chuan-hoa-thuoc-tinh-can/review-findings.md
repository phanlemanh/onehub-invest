# Review findings: chuan-hoa-thuoc-tinh-can (vòng 2)

## Trong hợp đồng

Không có.

## Ngoài hợp đồng — người quyết ở Gate 2

Các lỗi dưới đây nằm ngoài phạm vi đã duyệt ở Cổng Phạm vi và CHƯA qua bác bỏ đối kháng — người quyết, máy không sửa và không chấm thứ máy không được sửa.

- **S10 chọn snapshot mới nhất theo project_id, trái luật đọc theo (project_id, block_type) của DATA-CONTRACT và view 089**
  Người dùng thấy gì: Sau khi dự án của nguồn S10 được nối vào danh bạ, một lần thu chỉ về một phần dự án có thể làm mất số đã bù cho các căn còn lại, dù số cũ vẫn đúng.
  Căn cứ: Hôm nay chưa ảnh hưởng ai vì nguồn này chưa nối dự án nào, nhưng phải xử lý trước hoặc cùng lúc với việc nối, nếu không ô trên trang dự án sẽ trống lại.
  file: `pipeline/scripts/thuoc-tinh-can-nguon-kho.mjs`
  severity: medium
  Đề xuất: known-limits

- **mappings.yaml khai property_sub_type_raw của S10 về PropertyType, trong khi trục property_type của kho là PropertySubType**
  Người dùng thấy gì: Tài liệu khai nguồn ghi sai tên chuẩn quốc tế cho loại nhà của một nguồn; số trên màn không đổi, người làm sau có thể hiểu nhầm.
  Căn cứ: Hậu quả nhẹ, không mất hay lộ dữ liệu, và sửa sau rẻ.
  file: `pipeline/mappings.yaml`
  severity: low
  Đề xuất: known-limits

- **Sổ giới hạn còn để «song» bốn mục đã được sửa ngay trong nhánh này**
  Người dùng thấy gì: Sổ giới hạn đã biết sẽ còn đếm bốn lỗi đã sửa là đang tồn tại, nên người đọc sổ thấy tình trạng xấu hơn thực tế.
  Căn cứ: Không ảnh hưởng người dùng sản phẩm và không đụng dữ liệu, chỉ làm lệch con số theo dõi nội bộ; cập nhật sau rất rẻ.
  file: `_acceptance/so-gioi-han.tsv`
  severity: low
  Đề xuất: known-limits

- **Hình dạng 4 (âm tính không ghim thông điệp): ca cờ sai của --rut chỉ so mã thoát 2, mã này do rào --db-that trả thay**
  Người dùng thấy gì: Nếu sau này lớp chặn việc gõ sai lệnh rút số bị hỏng, bài kiểm tự động vẫn báo đạt.
  Căn cứ: Người dùng hôm nay không gặp gì; đây là độ chắc của bài kiểm, bổ sung sau rẻ.
  file: `pipeline/tests/thuoc-tinh-can-nguon-kho.itest.mjs`
  severity: medium
  Đề xuất: known-limits

- **Hình dạng 4 (âm tính một mình): WC của S08 chỉ có ca «0 thì undefined», không ca nào chứng giá trị dương ra số**
  Người dùng thấy gì: Nếu sau này số phòng vệ sinh từ một nguồn không còn được đọc, bài kiểm tự động không phát hiện.
  Căn cứ: Đợt này không bù ô phòng vệ sinh nào nên người dùng không bị ảnh hưởng, và thêm bài kiểm sau rất rẻ.
  file: `pipeline/tests/thuoc-tinh-can-chuan.test.mjs`
  severity: medium
  Đề xuất: known-limits

- **Hình dạng 4 (âm tính một mình): hai trong năm bảng chiếu so rỗng với rỗng trước và sau --ghi**
  Người dùng thấy gì: Bài kiểm chưa thật sự chứng được rằng số bù không làm đổi tên toà và số tin theo toà trong bản đưa lên cloud.
  Căn cứ: Chưa thấy sai lệch nào, nhưng đây là rào giữ số bù ở máy nội bộ nên cần ghi rõ phần chưa đo; bổ sung dữ liệu thử sau là rẻ.
  file: `pipeline/tests/thuoc-tinh-can-nguon-kho.itest.mjs`
  severity: medium
  Đề xuất: known-limits

- **Hình dạng 2 (fixture viết tay không qua khuôn bên ghi): mọi dòng S08 cấy với payload '{}', đường đọc diện tích cao tầng từ payload không được chạy**
  Người dùng thấy gì: Nếu việc đọc diện tích căn hộ cao tầng của một nguồn bị hỏng, bài kiểm tự động vẫn báo đạt và các ô diện tích có thể trống mà không ai được báo.
  Căn cứ: Số ô bù đợt này chủ yếu không phải diện tích cao tầng và không lộ dữ liệu; thêm dữ liệu thử sau là rẻ.
  file: `pipeline/tests/thuoc-tinh-can-nguon-kho.itest.mjs`
  severity: medium
  Đề xuất: known-limits

- **Hình dạng 3 (chuỗi có mặt thay cho quan hệ): probe mappings xanh khi S08.land_area khai «cao tầng → LivingArea»**
  Người dùng thấy gì: Nếu sau này ai khai nhầm diện tích đất thành diện tích ở cho căn cao tầng, phép kiểm tài liệu vẫn báo đạt.
  Căn cứ: Khai báo hiện tại đúng nên người dùng chưa gặp gì, nhưng đây đúng loại nhầm mà đợt này muốn chặn nên nên ghi lại để siết sau.
  file: `_acceptance/chuan-hoa-thuoc-tinh-can/probes/tai-lieu.mjs`
  severity: medium
  Đề xuất: known-limits

- **Hình dạng 3 (chuỗi có mặt thay cho quan hệ): ngưỡng mở S17 được tìm ở bất kỳ đâu trong mục, tráo ngưỡng giữa các đại lượng vẫn xanh**
  Người dùng thấy gì: Nếu ai đó tráo nhầm các ngưỡng mở lại việc thu trong tài liệu quy ước, phép kiểm tự động không nhận ra.
  Căn cứ: Việc mở lại thu do người quyết và đọc tài liệu trực tiếp, nên siết phép kiểm chữ này không đáng công.
  file: `_acceptance/chuan-hoa-thuoc-tinh-can/probes/tai-lieu.mjs`
  severity: low
  Đề xuất: wont-fix

- **Hình dạng 4 (âm tính một mình): vế diff của E8 chỉ đòi danh sách tệp chạm rỗng, không đối chứng diff có nội dung**
  Người dùng thấy gì: Phép kiểm rằng đợt này không đụng ngoài phạm vi có thể báo đạt mà thực ra không so gì, nhất là khi chạy lại sau lúc gộp.
  Căn cứ: Không ảnh hưởng người dùng hay dữ liệu, chỉ làm bằng chứng yếu hơn khi chạy lại; sửa sau rẻ.
  file: `_acceptance/chuan-hoa-thuoc-tinh-can/probes/pham-vi.sh`
  severity: medium
  Đề xuất: known-limits

- **Hình dạng 4 (âm tính một mình): khi bản chép đã có phát biểu ttc-, số dòng lệch của 181 được gán cứng 0 và in «ok»**
  Người dùng thấy gì: Chạy lại phép kiểm sau khi đã áp lên máy thu sẽ thấy báo đạt cho hai việc thực ra không được kiểm.
  Căn cứ: Bằng chứng lúc ký không bị ảnh hưởng và không đụng dữ liệu; chỉ cần nhớ không tin hai dòng đó ở lượt kiểm sau khi áp.
  file: `_acceptance/chuan-hoa-thuoc-tinh-can/probes/may-thu.mjs`
  severity: low
  Đề xuất: known-limits

- **Hình dạng 4 (âm tính một mình): ca «đầu ra của lệnh không có mã căn, tên snapshot, tên nguồn; dự án in tên ngắn» chỉ có doesNotMatch và không chạy lệnh**
  Người dùng thấy gì: Nếu sau này bản xuất của lệnh đối chiếu in tên dự án kèm dấu vết nguồn, bài kiểm tự động không phát hiện.
  Căn cứ: Chưa thấy lộ gì và đầu ra chỉ ở máy nội bộ, nhưng liên quan việc giấu nguồn nên nên ghi lại để bổ sung sau.
  file: `pipeline/tests/thuoc-tinh-can-nguon-kho.itest.mjs`
  severity: low
  Đề xuất: known-limits

- **Hình dạng 3 (có mặt thay cho quan hệ): soGiaTri tuyên «lần thu mới nhất» nhưng chỉ hỏi có dòng nào trùng mã và giờ**
  Người dùng thấy gì: Phép kiểm trên bản chép máy thu chưa chứng được số đã bù lấy đúng từ lần thu mới nhất của đúng dự án.
  Căn cứ: Chưa có dấu hiệu số sai và số bù rút lại được bằng một lệnh, nên ghi là giới hạn của bằng chứng.
  file: `_acceptance/chuan-hoa-thuoc-tinh-can/probes/may-thu.mjs`
  severity: low
  Đề xuất: known-limits

⚠ Cụm ngoài vùng phủ: 4/13 lỗi rơi vào file không bộ đo nào phủ (_acceptance/so-gioi-han.tsv, _acceptance/chuan-hoa-thuoc-tinh-can/probes/tai-lieu.mjs, _acceptance/chuan-hoa-thuoc-tinh-can/probes/pham-vi.sh) — dừng và quyết: mở rộng hợp đồng hay rút phạm vi.

