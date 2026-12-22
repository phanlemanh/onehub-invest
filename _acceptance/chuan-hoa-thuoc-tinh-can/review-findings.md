# Review findings: chuan-hoa-thuoc-tinh-can (vòng 2)

## Trong hợp đồng

Không có.

## Ngoài hợp đồng — người quyết ở Gate 2

Các lỗi dưới đây nằm ngoài phạm vi đã duyệt ở Cổng Phạm vi và CHƯA qua bác bỏ đối kháng — người quyết, máy không sửa và không chấm thứ máy không được sửa.

- **S10 chọn snapshot mới nhất theo project_id, trái luật đọc theo từng (project_id, block_type) của DATA-CONTRACT và view 089**
  Người dùng thấy gì: Sau khi dự án S10 được nối vào danh bạ, nếu lần thu mới chỉ có một loại khối thì các số đã bù của loại khối kia có thể bị rút dù vẫn đúng. Người xem sẽ thấy ô trống trở lại mà không có cảnh báo.
  Căn cứ: Hôm nay chưa ảnh hưởng ai vì S10 chưa bù ô nào, nhưng cần được xử lý trước hoặc cùng lúc với việc nối dự án S10, vì sau đó số sẽ biến mất âm thầm.
  file: `pipeline/scripts/thuoc-tinh-can-nguon-kho.mjs`
  severity: medium
  Đề xuất: known-limits

- **mappings.yaml khai property_sub_type_raw của S10 về PropertyType, trong khi trục property_type của kho là PropertySubType**
  Người dùng thấy gì: Sổ khai báo dữ liệu ghi sai tên chuẩn quốc tế cho loại nhà của S10. Số trên màn không đổi, nhưng người làm việc sau có thể hiểu nhầm.
  Căn cứ: Chỉ là sai trong tài liệu khai báo, không mất hay lộ dữ liệu, sửa sau rất rẻ.
  file: `pipeline/mappings.yaml`
  severity: low
  Đề xuất: known-limits

- **Sổ giới hạn còn để «song» bốn mục mà chính nhánh này đã sửa**
  Người dùng thấy gì: Sổ giới hạn còn tính các lỗi đã sửa và lỗi ghi trùng như đang tồn tại. Người quyết dựa vào sổ sẽ thấy nhiều giới hạn hơn thực tế.
  Căn cứ: Không ảnh hưởng người dùng sản phẩm và không đụng dữ liệu, chỉ làm sổ nội bộ kém chính xác, cập nhật sau rất rẻ.
  file: `_acceptance/so-gioi-han.tsv`
  severity: low
  Đề xuất: known-limits

- **S10 lấy lần thu mới nhất theo project_id thay vì (project_id, block_type): lần thu mới chỉ có một loại khối sẽ rút số bù còn đúng của loại khối kia**
  Người dùng thấy gì: Khi dự án S10 đã nối, một lần thu thiếu một loại khối có thể làm mất các số đúng của loại kia trên trang dự án mà không báo gì.
  Căn cứ: Chưa xảy ra hôm nay vì S10 chưa nối dự án nào, nhưng cần được xử lý trước hoặc cùng lúc với việc nối để số không biến mất âm thầm.
  file: `pipeline/scripts/thuoc-tinh-can-nguon-kho.mjs`
  severity: medium
  Đề xuất: known-limits

- **--ghi trên DB thiếu bảng không ghi gì mà vẫn thoát 0**
  Người dùng thấy gì: Người vận hành chạy lệnh ghi trên máy thiếu dữ liệu nguồn có thể tưởng đã ghi xong, trong khi không ô nào được bù.
  Căn cứ: Không hỏng hay mất dữ liệu, có in một dòng báo và chạy lại được sau khi bổ sung dữ liệu.
  file: `pipeline/scripts/thuoc-tinh-can-nguon-kho.mjs`
  severity: low
  Đề xuất: known-limits

- **Gọi --rut S08 --rut S10 trong một lệnh chỉ rút S08, lờ S10 và thoát 0**
  Người dùng thấy gì: Người vận hành yêu cầu rút cả hai nguồn trong một lần thì chỉ một nguồn được rút mà không được báo. Nếu sau đó làm bước lùi tiếp theo, số bù còn lại có thể theo lên bản trên cloud.
  Căn cứ: Chỉ xảy ra khi lùi và gõ gộp, rút riêng từng nguồn là tránh được, và hiện S10 chưa có số bù nào.
  file: `pipeline/scripts/thuoc-tinh-can-nguon-kho.mjs`
  severity: low
  Đề xuất: known-limits

- **Đổi khuôn chữ các dòng diện tích S08 làm phép kiểm reso của check-s08-inventory thôi tra ba trường diện tích mà vẫn báo đạt**
  Người dùng thấy gì: Phép tự kiểm tên trường chuẩn không còn soát các dòng diện tích của S08 nhưng vẫn báo đạt. Gõ sai tên ở đó sẽ không bị phát hiện.
  Căn cứ: Không đổi số nào người dùng thấy, chỉ giảm độ bảo vệ của một phép kiểm nội bộ và sửa sau rẻ.
  file: `pipeline/mappings.yaml`
  severity: low
  Đề xuất: known-limits

- **mappings.yaml khai property_sub_type_raw của S10 vào PropertyType, trái với trường đích thật là PropertySubType**
  Người dùng thấy gì: Tài liệu khai báo nguồn S10 gọi sai tên chuẩn của loại nhà. Dữ liệu hiển thị không đổi.
  Căn cứ: Sai về khai báo, không ảnh hưởng người dùng cuối, sửa sau rất rẻ.
  file: `pipeline/mappings.yaml`
  severity: low
  Đề xuất: known-limits

- **Hình dạng 4 (âm tính không ghim thông điệp): ca cờ sai của --rut chỉ so mã thoát 2, mã này do rào --db-that trả thay**
  Người dùng thấy gì: Nếu sau này phần chặn lệnh rút gõ sai bị gỡ mất, bộ thử tự động vẫn báo đạt. Người vận hành có thể không được chặn khi gõ nhầm.
  Căn cứ: Hiện chưa có hành vi sai, chỉ thiếu lớp bảo vệ cho thay đổi về sau và bổ sung rẻ.
  file: `pipeline/tests/thuoc-tinh-can-nguon-kho.itest.mjs`
  severity: medium
  Đề xuất: known-limits

- **Hình dạng 2 (fixture viết tay không qua khuôn bên ghi): mọi dòng S08 cấy với payload '{}', đường đọc diện tích cao tầng từ payload không được chạy**
  Người dùng thấy gì: Đường lấy diện tích căn cao tầng từ S08 chưa được thử trên dữ liệu thật dạng lưu trữ. Nếu nó đọc sai, các ô đó sẽ trống mà không ai hay.
  Căn cứ: Hiện không có ô diện tích cao tầng nào được bù nên người dùng chưa bị ảnh hưởng, nhưng nên ghi nhớ khi nguồn bắt đầu có số.
  file: `pipeline/tests/thuoc-tinh-can-nguon-kho.itest.mjs`
  severity: medium
  Đề xuất: known-limits

- **Hình dạng 4 (âm tính một mình): WC của S08 chỉ có ca «0 thì undefined», không ca nào chứng giá trị dương ra số**
  Người dùng thấy gì: Bộ thử không phát hiện được nếu số phòng vệ sinh từ S08 bị mất hẳn. Ô đó sẽ để trống mà không báo.
  Căn cứ: Hiện số ô phòng vệ sinh được bù là 0 nên người dùng chưa mất gì, bổ sung phép thử sau rẻ.
  file: `pipeline/tests/thuoc-tinh-can-chuan.test.mjs`
  severity: medium
  Đề xuất: known-limits

- **Hình dạng 4 (âm tính một mình): hai trong năm bảng chiếu so rỗng với rỗng trước và sau --ghi**
  Người dùng thấy gì: Phép thử không thật sự chứng được rằng tên toà và số tin theo toà giữ nguyên sau khi bù số.
  Căn cứ: Chưa thấy số nào bị đổi, chỉ là bằng chứng yếu hơn lời tuyên và bổ sung sau rẻ.
  file: `pipeline/tests/thuoc-tinh-can-nguon-kho.itest.mjs`
  severity: medium
  Đề xuất: known-limits

- **Hình dạng 3 (chuỗi có mặt thay cho quan hệ): probe mappings xanh khi S08.land_area khai «cao tầng → LivingArea»**
  Người dùng thấy gì: Phép soát tự động vẫn báo đạt nếu sau này ai đó khai nhầm nghĩa diện tích đất cho căn cao tầng.
  Căn cứ: Khai báo hiện tại không bị nêu là sai, rủi ro chỉ đến từ lần sửa sau.
  file: `_acceptance/chuan-hoa-thuoc-tinh-can/probes/tai-lieu.mjs`
  severity: medium
  Đề xuất: known-limits

- **Hình dạng 3 (chuỗi có mặt thay cho quan hệ): ngưỡng mở S17 được tìm ở bất kỳ đâu trong mục, tráo ngưỡng giữa các đại lượng vẫn xanh**
  Người dùng thấy gì: Nếu các ngưỡng mở lại việc thu S17 bị tráo cho nhau trong tài liệu, phép soát tự động không phát hiện được.
  Căn cứ: Tài liệu có người đọc trước khi quyết mở lại việc thu, nên siết phép soát tốn công hơn lợi ích.
  file: `_acceptance/chuan-hoa-thuoc-tinh-can/probes/tai-lieu.mjs`
  severity: low
  Đề xuất: wont-fix

- **Hình dạng 4 (âm tính một mình): vế diff của E8 chỉ đòi danh sách tệp chạm rỗng, không đối chứng diff có nội dung**
  Người dùng thấy gì: Phép kiểm rằng việc này không đụng đường đẩy dữ liệu lên cloud có thể báo đạt mà thật ra chưa so gì, nhất là khi chạy lại sau khi gộp.
  Căn cứ: Chưa thấy dữ liệu nào đi lên ngoài ý muốn, nhưng không nên coi kết quả chạy lại sau gộp là bằng chứng.
  file: `_acceptance/chuan-hoa-thuoc-tinh-can/probes/pham-vi.sh`
  severity: medium
  Đề xuất: known-limits

- **Hình dạng 4 (âm tính một mình): khi bản chép đã có phát biểu ttc-, số dòng lệch của 181 được gán cứng 0 và in «ok»**
  Người dùng thấy gì: Khi chạy lại trên bản dữ liệu đã có số bù, phép kiểm báo đạt cho một so sánh chưa hề làm. Người đọc kết quả có thể tin nhầm.
  Căn cứ: Chỉ ảnh hưởng lượt chạy lại, không đổi dữ liệu, sửa sau rẻ.
  file: `_acceptance/chuan-hoa-thuoc-tinh-can/probes/may-thu.mjs`
  severity: low
  Đề xuất: known-limits

- **Hình dạng 4 (âm tính một mình): ca «đầu ra của lệnh không có mã căn, tên snapshot, tên nguồn; dự án in tên ngắn» chỉ có doesNotMatch và không chạy lệnh**
  Người dùng thấy gì: Bộ thử chưa soát đúng bản in mà người vận hành thấy. Nếu sau này bản in lộ mã căn hay tên nguồn thật thì có thể không bị bắt.
  Căn cứ: Chưa thấy lộ dữ liệu nào và đầu ra chỉ hiện ở máy thu, nhưng nên ghi lại vì liên quan tên nguồn.
  file: `pipeline/tests/thuoc-tinh-can-nguon-kho.itest.mjs`
  severity: low
  Đề xuất: known-limits

- **Hình dạng 3 (có mặt thay cho quan hệ): soGiaTri tuyên «lần thu mới nhất» nhưng chỉ hỏi có dòng nào trùng mã và giờ**
  Người dùng thấy gì: Phép kiểm trên bản chép không chứng được rằng số bù lấy đúng từ lần thu mới nhất. Nếu lệnh lấy nhầm số cũ, người xem có thể thấy số lỗi thời.
  Căn cứ: Chưa thấy số sai nào, chỉ là bằng chứng yếu, và số bù rút ghi lại được.
  file: `_acceptance/chuan-hoa-thuoc-tinh-can/probes/may-thu.mjs`
  severity: low
  Đề xuất: known-limits

⚠ Cụm ngoài vùng phủ: 4/18 lỗi rơi vào file không bộ đo nào phủ (_acceptance/so-gioi-han.tsv, _acceptance/chuan-hoa-thuoc-tinh-can/probes/tai-lieu.mjs, _acceptance/chuan-hoa-thuoc-tinh-can/probes/pham-vi.sh) — dừng và quyết: mở rộng hợp đồng hay rút phạm vi.

