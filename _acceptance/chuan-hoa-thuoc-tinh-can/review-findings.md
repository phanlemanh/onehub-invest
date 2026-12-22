# Review findings: chuan-hoa-thuoc-tinh-can (vòng 1)

## Trong hợp đồng

- **Phát biểu ttc-s08/ttc-s10 tự lên cloud và ra data-api qua registry_units, trái AC-7, mục ngoài phạm vi và ap.md** — `pipeline/scripts/thuoc-tinh-can-nguon-kho.mjs:163` · high · AC: AC-7
  Lệnh --ghi chèn phát biểu Unit lớp observed cho living_area, bedrooms, bathrooms, property_type vào field_assertions. View tính registry_units (db/migrations/173_danh_ba_len_cloud.sql:53-73, đổi tên thành v_chieu_units ở 175) đọc đúng bốn trường này từ field_assertions của Unit, chỉ bỏ dòng đã rút và registry_inherit, không lọc rule_id hay nguồn. registry_units nằm trong FILL của pipeline/sync-cloud.mjs:85. scripts/cloud-sync.sh:32 tự làm tươi bản chiếu khi cũ hơn 20 giờ, lượt sync kế đẩy lên, rồi data-api/src/routes/properties.ts:311 và :338 trả ra cho khách API.  Hậu quả: áp ap.md xong thì số S08 (527 ô phòng ngủ ở Grand Park và Ocean Park 1; sàn ở toà nào có trong bản chiếu) tự lên Supabase và API mà không ai bấm gì. Điều này trái ba chỗ đã khai: contract AC-7 («sync-cloud không đẩy thêm bảng hay dòng nào»), Out of scope («Đưa thuộc tính căn lên cloud hay cổng Invest»), ap.md dòng 3 («không đụng cloud»). AGENTS.md còn đòi lời riêng của Mạnh cho ghi dữ liệu trên cloud, chữ ký Cổng Bằng chứng không phủ.  Cùng gốc: v_toa_l4 (173:23-30) coi mọi phát biểu Unit property_type = 'house' chưa rút là toà thấp tầng và loại cả toà khỏi registry_buildings. Khi S10 được nối (DA79), một ô loại nhà do lệnh này bù có thể làm cả toà biến mất khỏi bản chiếu cloud và API.
- **E8 xanh giả: phép kiểm «không đẩy thêm lên cloud» chỉ so tên bảng gốc, bỏ sót bảng chiếu dẫn xuất registry_units** — `_acceptance/chuan-hoa-thuoc-tinh-can/probes/pham-vi.mjs:17` · medium · AC: AC-7
  Probe chỉ báo đỏ khi FILL chứa trực tiếp field_assertions, v_unit_thuoc_tinh hoặc ba bảng stg_*. FILL đang có registry_units (pipeline/sync-cloud.mjs:85), mà bảng này dựng từ chính các phát biểu Unit hàng này ghi (migration 173, 175). Vì vậy E8 thoát 0 và in «danh sách đẩy … không có bảng thuộc tính căn» trong khi living_area, bedrooms, bathrooms, property_type vẫn lên cloud. Chiều đỏ tự chạy chỉ cấy field_assertions vào FILL nên không lộ chỗ hở. Bằng chứng cho vế cloud của AC-7 không có giá trị; cần đo nội dung v_chieu_units/registry_units trước và sau --ghi.
- **Rào --db-that bị bỏ qua khi DATABASE_URL không ghi tên DB, dù pg vẫn nối vào `oneinvest`** — `pipeline/scripts/thuoc-tinh-can-nguon-kho.mjs:219` · low · AC: AC-5
  Rào chỉ so `u.pathname` với "oneinvest". URL không có phần tên DB, vd `postgres://oneinvest:…@localhost:5433`, cho pathname rỗng nên không đòi --db-that, trong khi pg lấy tên người dùng làm tên DB (đã kiểm: client.database = "oneinvest"), tức đúng DB máy thu. Đã chạy `--ghi` không kèm --db-that với URL dạng này (cổng 1): lệnh đi qua rào tới bước nối (ECONNREFUSED, mã 1) thay vì thoát 2. Trái AC-5 «ghi vào DB máy thu đòi cờ --db-that». Cách sửa: so `c.database` của Client thay cho pathname.

## Ngoài hợp đồng — người quyết ở Gate 2

Các lỗi dưới đây nằm ngoài phạm vi đã duyệt ở Cổng Phạm vi và CHƯA qua bác bỏ đối kháng — người quyết, máy không sửa và không chấm thứ máy không được sửa.

- **S10 chọn snapshot mới nhất theo project_id, trái DATA-CONTRACT và view 089 (theo project_id × block_type)**
    Người dùng thấy gì: Sau khi nối dự án của nguồn S10, một lần thu thiếu một loại khối có thể làm hệ thống gỡ hàng loạt thuộc tính căn đã bù, dù số cũ vẫn đúng.
    Căn cứ: Hôm nay chưa ai bị ảnh hưởng vì nguồn này chưa nối dự án nào, nhưng cần ghi lại để xử lý trước khi nối, vì sau đó số trên trang dự án có thể mất đi.
    file: `pipeline/scripts/thuoc-tinh-can-nguon-kho.mjs`
    severity: medium
    Đề xuất: known-limits

- **mappings.yaml S10 khai loại nhà vào PropertyType, trái trục property_type = PropertySubType của kho**
    Người dùng thấy gì: Sổ quy ước dữ liệu ghi sai tên chuẩn của trường loại nhà cho một nguồn, nên người đọc sổ có thể hiểu khác giữa hai nguồn.
    Căn cứ: Đây là lỗi ghi chép, không làm sai hay lộ dữ liệu người dùng đang thấy, sửa sau rất rẻ.
    file: `pipeline/mappings.yaml`
    severity: low
    Đề xuất: known-limits

- **card-plain.json và card.html còn sàn 900 và 1.200 ô, lệch hợp đồng đã sửa còn 650 và 723**
    Người dùng thấy gì: Bản tóm tắt cho người ký còn ghi mức sàn cũ 900 ô và ước 1.200 ô, trong khi tiêu chí đang chấm là sàn 650 và đếm được 723.
    Căn cứ: Không đụng dữ liệu, nhưng người ký cần biết số đúng là 650 và 723; nếu dựng lại thẻ thì sửa rất rẻ.
    file: `_acceptance/chuan-hoa-thuoc-tinh-can/card-plain.json`
    severity: low
    Đề xuất: known-limits

- **Rào «lọc không trúng ca nào thì thoát 1» không bao giờ đỏ: thuan.sh và db.sh xanh khi 0 ca chạy**
    Người dùng thấy gì: Nếu sau này các bài kiểm bị đổi tên hay xoá, bộ nghiệm thu vẫn báo đạt dù không kiểm gì.
    Căn cứ: Người dùng không thấy gì hôm nay và không mất dữ liệu; rủi ro là về sau tin nhầm vào kết quả kiểm, sửa rẻ.
    file: `_acceptance/chuan-hoa-thuoc-tinh-can/probes/thuan.sh`
    severity: medium
    Đề xuất: known-limits

- **Rào «máy chủ ngoài máy này luôn bị chặn» bị PGHOST vượt qua, lệnh vẫn nối tới máy chủ ngoài**
    Người dùng thấy gì: Với một cấu hình môi trường bất thường, lệnh bù thuộc tính có thể ghi vào cơ sở dữ liệu ở máy khác dù đã hứa luôn chặn.
    Căn cứ: Chỉ xảy ra khi người vận hành đặt hai cấu hình trỏ lệch nhau, nhưng nếu xảy ra thì ghi nhầm nơi, nên cần ghi rõ là hạn chế đã biết.
    file: `pipeline/scripts/thuoc-tinh-can-nguon-kho.mjs`
    severity: medium
    Đề xuất: known-limits

- **--ghi trên DB thiếu bảng không ghi gì nhưng vẫn thoát 0**
    Người dùng thấy gì: Chạy lệnh ghi trên cơ sở dữ liệu chưa đủ bảng thì không ghi được gì nhưng vẫn được coi là thành công, người chạy chỉ biết nếu đọc dòng thông báo.
    Căn cứ: Không mất hay sai dữ liệu, chạy lại là được sau khi có đủ bảng.
    file: `pipeline/scripts/thuoc-tinh-can-nguon-kho.mjs`
    severity: low
    Đề xuất: known-limits

- **Hình dạng 4 (âm tính một mình): phòng ngủ và WC của S08 chỉ có ca «0 thì undefined», không có ca nào chứng giá trị dương ra số**
    Người dùng thấy gì: Nếu sau này hệ thống ngừng đọc số phòng tắm của một nguồn thì không phép kiểm nào báo, và trang dự án sẽ thiếu số đó mà không ai hay.
    Căn cứ: Hiện không có số nào sai; rủi ro chỉ đến khi có người sửa về sau, bổ sung bài kiểm lúc nào cũng rẻ.
    file: `pipeline/tests/thuoc-tinh-can-chuan.test.mjs`
    severity: high
    Đề xuất: known-limits

- **Hình dạng 3 (chỉ xét chuỗi có mặt): rào «lọc không trúng ca nào thoát 1» khớp cả dòng «pass 1» của chính tệp, nên 0 ca chạy vẫn xanh**
    Người dùng thấy gì: Bộ nghiệm thu có thể báo đạt cả khi không bài kiểm nào thật sự chạy.
    Căn cứ: Không ảnh hưởng người dùng hay dữ liệu hôm nay, chỉ làm yếu lần kiểm sau, sửa rẻ.
    file: `_acceptance/chuan-hoa-thuoc-tinh-can/probes/thuan.sh`
    severity: medium
    Đề xuất: known-limits

- **Hình dạng 2 (fixture viết tay đúng khuôn bên đọc): dòng S08 cấy với payload '{}' nên đường đọc diện tích cao tầng từ payload chưa bao giờ được chạy**
    Người dùng thấy gì: Đường đọc diện tích căn hộ cao tầng của một nguồn chưa được thử đầu cuối; số viết bằng dấu phẩy, nếu có, sẽ bị bỏ lặng thành ô trống.
    Căn cứ: Hậu quả tệ nhất là thiếu số chứ không ghi số sai, và phần diện tích này hôm nay không bù ô nào.
    file: `pipeline/tests/thuoc-tinh-can-nguon-kho.itest.mjs`
    severity: medium
    Đề xuất: known-limits

- **Hình dạng 4 (âm tính một mình): ca «đầu ra của lệnh không có mã căn, tên snapshot, tên nguồn; dự án in tên ngắn» chỉ có doesNotMatch và không đo đầu ra của lệnh**
    Người dùng thấy gì: Nếu sau này đầu ra của lệnh vô tình in kèm mã nguồn trước tên dự án hay thông tin không nên in, phép kiểm có thể không phát hiện.
    Căn cứ: Hiện chưa thấy lộ gì và đầu ra chỉ người vận hành đọc trên máy, bổ sung bài kiểm sau là rẻ.
    file: `pipeline/tests/thuoc-tinh-can-nguon-kho.itest.mjs`
    severity: medium
    Đề xuất: known-limits

- **Hình dạng 3 (đo «có mặt» thay cho quan hệ): soGiaTri tuyên giá trị thuộc «lần thu mới nhất» nhưng chỉ hỏi có dòng nào trùng, không ràng dự án hay snapshot mới nhất**
    Người dùng thấy gì: Phép kiểm trên bản chép máy thu không phát hiện được nếu số bù lấy nhầm từ lần thu cũ hay từ dự án khác có mã trùng.
    Căn cứ: Chưa có bằng chứng số nào bị lấy nhầm, và phát biểu đã ghi rút lại được nếu sau này phát hiện.
    file: `_acceptance/chuan-hoa-thuoc-tinh-can/probes/may-thu.mjs`
    severity: low
    Đề xuất: known-limits

- **Hình dạng 3 (chuỗi có mặt thay cho quan hệ): ngưỡng của bốn điều kiện mở S17 được tìm ở bất kỳ đâu trong mục, không gắn với điều kiện nào**
    Người dùng thấy gì: Nếu ai đó đổi lẫn ngưỡng giữa các điều kiện mở lại việc thu trong tài liệu, phép kiểm tự động không bắt được.
    Căn cứ: Tài liệu do người đọc và duyệt, khả năng xảy ra thấp, công viết phép kiểm chặt hơn không tương xứng.
    file: `_acceptance/chuan-hoa-thuoc-tinh-can/probes/tai-lieu.mjs`
    severity: low
    Đề xuất: wont-fix

⚠ Cụm ngoài vùng phủ: 5/15 lỗi rơi vào file không bộ đo nào phủ (_acceptance/chuan-hoa-thuoc-tinh-can/probes/pham-vi.mjs, _acceptance/chuan-hoa-thuoc-tinh-can/card-plain.json, _acceptance/chuan-hoa-thuoc-tinh-can/probes/thuan.sh, _acceptance/chuan-hoa-thuoc-tinh-can/probes/tai-lieu.mjs) — dừng và quyết: mở rộng hợp đồng hay rút phạm vi.
