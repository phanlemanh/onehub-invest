## Trong hợp đồng

- **Mẫu khoá json cấm không khớp `ma_tai_khoan`, tên khoá thật mà repo dùng cho mã tài khoản Zalo** — `pipeline/sync-cloud.mjs:1293` · medium · AC: AC-4
  MAU_COT_CAM chỉ bắt mã tài khoản Zalo theo dạng zalo_(uid|id|user_id|account). Khoá thật trong repo là `ma_tai_khoan`: pipeline/lib/lien-lac-ho-so.mjs dòng 82 ghi evidence { ma_tai_khoan, captured_at, source_id } vào party_contacts, và cột cùng tên có ở stg_s03_ho_so (migration 080). Chạy thử regex với "ma_tai_khoan" trả false. Vì vậy vế soát khoá json (COT_JSON_NGUOI) và vế soát tên cột của nguoiLeaks đều cho qua đúng dữ liệu mà AC-4 và luật 6 nói là bị bắt; thước E7 (khoaJsonCam) dùng chung mẫu nên cũng báo 0. Hôm nay chỉ còn bộ lọc kind = 'sdt' giữ các dòng chat_profile ở lại. Một dòng `sdt` hay party_roles mang evidence.ma_tai_khoan sẽ lên cloud mà bộ soát vẫn xanh. Test chỉ cấy khoá dạng zalo_* nên không lộ.

## Ngoài hợp đồng — người quyết ở Gate 2

Các lỗi dưới đây nằm ngoài phạm vi đã duyệt ở Cổng Phạm vi và CHƯA qua bác bỏ đối kháng — người quyết, máy không sửa và không chấm thứ máy không được sửa.

- **Sáu bảng Người lên cloud mà không áp bộ lọc tin S03 đọc từ ảnh (trái ADR-0018 mục 6)**
  Người dùng thấy gì: Người chỉ có tin đọc từ ảnh vẫn có thể lên cloud kèm tên, SĐT và mã tin của họ, dù luật nói nhóm này ở lại máy thu. Số liệu hoạt động trên cloud cũng đếm cả các tin đó.
  Căn cứ: Đây là quyết định chính sách về dữ liệu rời máy, chưa có lời của Mạnh, nên cần một việc riêng chứ không nên sửa lẻ trong hàng này.
  file: `pipeline/sync-cloud.mjs`
  severity: medium
  Đề xuất: new-contract

- **Tờ áp ghi bước 3 và bước 4 cần lời riêng, nhưng sau bước 2 lượt cloud-sync 15 phút tự ghi**
  Người dùng thấy gì: Nếu áp từng bước tách rời, lượt đồng bộ tự động có thể chạy giữa chừng và làm mọi bảng cloud ngừng cập nhật cho tới khi áp đủ quyền. Dữ liệu không mất, chỉ chậm.
  Căn cứ: Hậu quả tạm thời và tự hết khi áp đủ các bước; người áp có thể tránh bằng cách áp liền hai bước.
  file: `_acceptance/danh-ba-nguoi-len-cloud/ap.md`
  severity: medium
  Đề xuất: known-limits

- **Leak gate thêm 5 tới 10 lời gọi cloud tuần tự trong khi trần 45 s giữ nguyên và lượt thật đã dùng 28–34 s**
  Người dùng thấy gì: Lượt đồng bộ có thể báo lỗi vì bước soát rò rỉ quá giờ dù dữ liệu đã ghi xong, và lúc đó vi phạm rò thật nếu có sẽ không được báo.
  Căn cứ: Dữ liệu vẫn ghi đúng và lượt sau chạy lại được, nhưng bước soát an toàn bị cắt nên cần đo thật sớm sau khi áp.
  file: `pipeline/sync-cloud.mjs`
  severity: medium
  Đề xuất: known-limits

- **Sáu bảng Người lên cloud không lọc người bán và vai của tin S03 đọc từ ảnh (ADR-0018 mục 6)**
  Người dùng thấy gì: Tên, SĐT và mã tin của người chỉ có tin đọc từ ảnh có thể lên cloud trái với luật giữ chúng ở máy thu. Bảng số liệu trên cloud cũng lệch so với danh sách tin.
  Căn cứ: Dữ liệu người bán đã rời máy thì khó rút lại, nhưng đây là quyết định chính sách cần Mạnh chốt trước khi áp lên cloud.
  file: `pipeline/sync-cloud.mjs`
  severity: medium
  Đề xuất: new-contract

- **Áp bước 2 mà chưa áp bước 3 làm hỏng mọi lượt sync; lời riêng của bước 4 không chặn được lượt đẩy đầu**
  Người dùng thấy gì: Áp thiếu bước hoặc sai thứ tự thì đồng bộ tự động hỏng, hoặc ghi dữ liệu Người lên cloud sớm hơn lời cho phép.
  Căn cứ: Không mất dữ liệu nhưng có thể ghi lên cloud trước khi Mạnh gật đầu; nên ghi thành lưu ý cho người áp.
  file: `_acceptance/danh-ba-nguoi-len-cloud/ap.md`
  severity: medium
  Đề xuất: known-limits

- **Lệnh --hai-phia cắt micro-giây của mốc created_at nên dung sai gồm cả lô người đã có trên cloud**
  Người dùng thấy gì: Lệnh so số người giữa cloud và máy thu có thể in khớp dù cloud thiếu một lô người cuối.
  Căn cứ: Chỉ làm phép kiểm sau áp lỏng hơn, người đọc số vẫn kiểm lại được và sửa sau rẻ.
  file: `pipeline/scripts/do-danh-ba-nguoi-cloud.mjs`
  severity: low
  Đề xuất: known-limits

- **Trên cloud, bí danh tên mới nhất bị che về NULL che khuất tên hợp lệ cũ hơn trong danh sách**
  Người dùng thấy gì: Một người hiếm gặp có tên mới nhất bị che sẽ hiện như không có tên trên cloud dù còn tên cũ hợp lệ.
  Căn cứ: Chỉ ảnh hưởng một dòng giá trị rất ít (1 trong hơn 119 nghìn), không mất dữ liệu và máy thu vẫn đúng.
  file: `app/src/lib/ops/people.ts`
  severity: low
  Đề xuất: known-limits

- **Hình dạng 2 (fixture viết tay đúng khuôn, không rút từ bên đọc thật): NG5-AC-5/chi-muc EXPLAIN năm câu tự viết, câu «tìm theo tên» không phải câu mà /ops/people chạy**
  Người dùng thấy gì: Tìm người theo tên trên cloud có thể chậm khi bảng lớn mà bài thử không phát hiện.
  Căn cứ: Chỉ ảnh hưởng tốc độ, không sai dữ liệu, và đo lại sau áp rồi thêm chỉ mục sau là việc rẻ.
  file: `pipeline/tests/danh-ba-nguoi-ddl.itest.mjs`
  severity: medium
  Đề xuất: known-limits

- **Hình dạng 2 (fixture viết tay đúng khuôn bên đọc): offer_registry_link của khuôn cloud E6 dựng tay bốn cột và nạp bằng câu tự viết, không đi qua view 148 hay tệp DDL cloud của nó**
  Người dùng thấy gì: Lọc theo dự án trên cloud được thử trên dữ liệu đơn giản hơn dữ liệu thật, nên có thể sót ca lạ.
  Căn cứ: Không mất dữ liệu, chỉ là bài thử chưa phủ hết; lỗi nếu có sẽ hiện ở lượt đo sau áp và sửa sau không đắt.
  file: `app/tests/danh-ba-nguoi-len-cloud.test.tsx`
  severity: medium
  Đề xuất: known-limits

- **Hình dạng 1 (đo chỉ dẫn thay vì đầu ra): rào «mọi CREATE TABLE trong thước E7 nằm trong lược đồ tạm» chỉ grep mã nguồn .mjs, không thấy tệp DDL mà thước thực thi**
  Người dùng thấy gì: Nếu dòng chọn lược đồ tạm bị sửa sai, lệnh đo có thể tạo bảng vào lược đồ thật mà bài thử vẫn xanh.
  Căn cứ: Cần một sửa đổi sai khác mới xảy ra, và lệnh đo chạy trên bản chép chứ không trên cloud thật.
  file: `pipeline/scripts/do-danh-ba-nguoi-cloud.test.mjs`
  severity: medium
  Đề xuất: known-limits

- **Hình dạng 5 (tuyên quét lớp, chỉ có điểm-case): mẫu cột cấm MAU_COT_CAM có chín nhánh, ca E4 chỉ cấy một phần, không có ma trận nhánh × vị trí**
  Người dùng thấy gì: Một số kiểu tên cột cấm chưa có bài thử riêng nên nếu mẫu bị sửa hỏng, có thể không ai biết ngay.
  Căn cứ: Chỉ là độ phủ bài thử, không ảnh hưởng người dùng hôm nay và bổ sung sau rẻ.
  file: `pipeline/sync-cloud-danh-ba-nguoi.test.mjs`
  severity: low
  Đề xuất: known-limits

- **Hình dạng 5 (tuyên quét lớp, chỉ có điểm-case): E1 hứa băm nội dung mọi bảng có sẵn trước và sau migration, test chỉ băm bốn bảng**
  Người dùng thấy gì: Bài thử không phát hiện nếu migration lỡ sửa dữ liệu ở vài bảng danh bạ ít dùng.
  Căn cứ: Migration hiện chỉ tạo view, nên rủi ro thấp và có bước soát chữ bù.
  file: `pipeline/tests/danh-ba-nguoi-len-cloud.itest.mjs`
  severity: low
  Đề xuất: known-limits

- **Hình dạng 5 (tuyên đủ lớp nhưng so với chính danh sách của mình): «SQL_DEM_THANG đủ sáu bảng Người» so với BANG chép tay cùng tệp, không so BANG_NGUOI của sync-cloud**
  Người dùng thấy gì: Nếu sau này thêm bảng Người vào đồng bộ, lệnh đo có thể không đo bảng mới mà vẫn báo xanh.
  Căn cứ: Chỉ xảy ra khi có thay đổi sau này, không ảnh hưởng dữ liệu hiện tại, và thêm bài so sánh sau là rẻ.
  file: `pipeline/scripts/do-danh-ba-nguoi-cloud.test.mjs`
  severity: low
  Đề xuất: known-limits

- **Hình dạng 4 (âm tính một mình, không đối chứng dương): bộ đếm 42P01 trên đường pool của trang chưa từng được chứng minh là đếm được, chiều đỏ chỉ thử client qc**
  Người dùng thấy gì: Một trang Người trên cloud có thể lỗi thiếu bảng mà bài thử vẫn báo không lỗi.
  Căn cứ: Lỗi nếu có sẽ hiện ngay khi mở trang sau áp và người dùng tải lại được, sửa sau không đắt.
  file: `app/tests/danh-ba-nguoi-len-cloud.test.tsx`
  severity: low
  Đề xuất: known-limits

- **Hình dạng 4 (âm tính một mình, không đối chứng dương): HS-AC-7 khẳng định 0 truy vấn bằng bộ đếm không được chứng minh, và regex còn dò tên bảng cũ registry_aliases**
  Người dùng thấy gì: Bài thử có thể xanh dù trang hồ sơ vẫn truy vấn khi thiếu bảng, nên trang có thể chậm hoặc lỗi trong ca hiếm.
  Căn cứ: Chỉ là bài thử yếu, người dùng chỉ gặp khi thiếu bảng, và sửa bộ đếm sau rẻ.
  file: `app/tests/ho-so-360-nguoi.test.tsx`
  severity: low
  Đề xuất: known-limits

⚠ Cụm ngoài vùng phủ: 3/16 lỗi rơi vào file không bộ đo nào phủ (pipeline/scripts/do-danh-ba-nguoi-cloud.test.mjs, app/tests/ho-so-360-nguoi.test.tsx) — dừng và quyết: mở rộng hợp đồng hay rút phạm vi.
