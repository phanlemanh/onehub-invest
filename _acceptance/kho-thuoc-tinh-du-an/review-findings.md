# Review findings: kho-thuoc-tinh-du-an (round 2)

## Trong hợp đồng

- **Hồ sơ áp thiếu số chạy thử của chính migration 171 nên chưa đủ năm thứ**
  AC: AC-9
  file: `_acceptance/kho-thuoc-tinh-du-an/ap-may-thu/ho-so-ap.md:22`
  severity: medium
  source: conventions
  detail: Theo AGENTS.md (mục «Ai quyết gì»), chữ ký Cổng Bằng chứng chỉ phủ việc áp khi hồ sơ có đủ năm thứ: lệnh áp, số chạy thử, sao lưu trước, cách lùi, lệnh kiểm sau. Mục 2 của hồ sơ tự ghi «Số dưới đây đo trên bản 162 (05/12), chưa đo lại với 171 … chưa có số mới thì hồ sơ thiếu «số chạy thử»». Bảng vẫn giữ số của nhánh 4bc153920 (bản 162). Bản 171 khác ở chỗ ảnh hưởng thẳng tới phép so: thân hàm field_assertions_gia_tri_169 được viết lại, sổ thêm 48 dòng thay vì 49, lùi có thêm phần rút dòng Building. Nghĩa là thứ đang được trình ký chưa được chạy thử trên bản chép DB máy thu. Cần chạy lại probes/ap-thu-ban-chep.sh với 171 và thay bảng trước khi trình Cổng Bằng chứng hoặc gộp.

- **Hình dạng 5 (tuyên quét lớp, chỉ có điểm-case): E4 hứa «mọi hoán vị thứ tự của ca nhiều lời» nhưng chỉ CA4 được hoán vị**
  AC: AC-4
  file: `pipeline/scripts/kho-thuoc-tinh-du-an.test.mjs:400`
  severity: medium
  source: measurement
  detail: Theo evals.yaml, E4 hứa «ghi lại ở mọi hoán vị thứ tự của ca nhiều lời, kết quả bằng nhau». Vòng `hoanVi(loi)` chỉ chạy cho bảng CA4 (dòng 349-358). Các ca toạ độ trong CAP (dòng 392-406) có ca nhiều lời: «cùng giá trị sau làm tròn 4 số lẻ», «lệch một bên thì cả cặp lệch», «người quyết một bên thì trống». Các ca này luôn ghi theo đúng một thứ tự: lời vĩ độ trước, kinh độ sau, S08 trước S07. Ca «hai nguồn cùng giá trị, rút một» (373-380) và «một nguồn một giá trị» (382-389) cũng chỉ chạy một thứ tự. Vì vậy lời hứa áp cho cả lớp ca nhiều lời, nhưng phép đo chỉ phủ một phần lớp đó. Kết quả của view cặp toạ độ còn phụ thuộc thứ tự ghi hay không thì không ca nào đo.

- **Hình dạng 2 (fixture viết tay đúng khuôn bên đọc): đối chiếu DD 2.1 đọc bản trích cùng PR, không kiểm băm với nguồn**
  AC: AC-8
  file: `pipeline/scripts/kho-thuoc-tinh-du-an.test.mjs:633`
  severity: medium
  source: measurement
  detail: KTT-AC-8 đọc `discovery/dd-2.1-trich.json` (dòng 633). Tệp này nằm trong chính diff của nhánh, có khuôn `building_fields[{resource, field}]` khớp đúng cách test dùng ở dòng 643: `${x.resource}.${x.field}`. Assert `co.has(`${m.dd_resource}.${m.dd}`)` ở dòng 648 đo sổ mappings.yaml so với bản trích này. Không có bước nào rút bản trích từ dd-2.1.json: tệp gốc không có trong repo, và test không so trường `sha256` ghi trong bản trích. E8 hứa «trích từ dd-2.1.json, có băm tệp gốc», nhưng băm chỉ là một chuỗi được ghi ra, không được kiểm. Thêm một dòng tên field không có thật vào bản trích thì ca vẫn xanh. Phép so field RESO thứ hai (dòng 647) dùng bảng RESO viết tay cũng trong test. Vậy cả hai vế đều là dữ liệu tác giả tự viết, không round-trip với Data Dictionary thật.

## Ngoài hợp đồng — người quyết ở Gate 2

Các lỗi dưới đây nằm ngoài phạm vi đã duyệt ở Cổng Phạm vi và CHƯA qua bác bỏ đối kháng — người quyết, máy không sửa và không chấm thứ máy không được sửa.

- **Lùi khi đã có dòng nút để lại CHECK mở cho Subdivision và Complex nhưng không còn trigger canh**
  Người dùng thấy gì: Nếu phải lùi bản cập nhật sau khi đã có dữ liệu dự án, hệ thống vẫn cho ghi thêm thông tin vào dự án và phân khu mà không bị kiểm tra đúng sai. Dữ liệu sai có thể lọt vào trong khoảng thời gian đã lùi.
  Căn cứ: Chỉ xảy ra khi lùi, một tình huống hiếm và có chủ ý; dữ liệu không bị mất và dò lại được, nên ghi lại làm hạn chế đã biết là đủ.
  file: `_acceptance/kho-thuoc-tinh-du-an/ap-may-thu/lui-171.sql`
  severity: low
  Đề xuất: known-limits

- **Cổng nghe giả của ca KTT-AC-5 không bao giờ đỏ được**
  Người dùng thấy gì: Không gì thấy ngay; phép đo «DATABASE_URL ngoài máy thì không mở kết nối» đếm lượt kết nối vào một cổng nghe giả, nhưng cách dựng cổng khiến số đếm luôn bằng 0 kể cả khi lệnh có mở kết nối, nên lời hứa này chưa có phép đo thật.
  Căn cứ: Phát hiện ở lượt bị loại vì hạ tầng `.acceptance-runs/kho-thuoc-tinh-du-an/r2-wf_ff820c12/`; GS chỉ định ghi thành mục ngoài hợp đồng để Mạnh quyết ở Cổng Bằng chứng.
  file: `pipeline/scripts/kho-thuoc-tinh-du-an.test.mjs`
  severity: medium

- **Bản trích DD 2.1 là bản tự làm, không đối chiếu với tệp gốc**
  Người dùng thấy gì: Tên trường RESO trên dự án có thể sai mà phép kiểm vẫn xanh, vì phép so đọc bản trích nằm trong chính nhánh, chưa kiểm băm với dd-2.1.json gốc (xem thêm mục AC-8 ở «Trong hợp đồng»).
  Căn cứ: GS chỉ định ghi thành mục ngoài hợp đồng để Mạnh quyết ở Cổng Bằng chứng; máy không tự ghi Known limits.
  file: `_acceptance/kho-thuoc-tinh-du-an/discovery/dd-2.1-trich.json`
  severity: medium

Cụm ngoài vùng phủ: cluster: n-a (không đo được — không eval nào khai paths, hoặc dưới ngưỡng cụm).
