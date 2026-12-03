## Trong hợp đồng

- **Lệnh E10 đăng ký trong config thiếu --tu nên luôn thoát mã 2**
  file: `_acceptance/config.yaml:517`
  severity: medium
  AC: AC-10
  source: conventions
  detail: `pl38_do` chạy `node pipeline/scripts/do-s06-cho-thanh-tin.mjs` không có tham số. Script bắt buộc `--tu <mốc áp>`; thiếu thì in cách dùng và thoát 2 trước khi mở DB. Vì vậy E10 (AC-10) chạy theo `config:executors.script.pl38_do` không bao giờ đo được số nào. Chỉ lệnh gõ tay trong ap.md chạy được. Ngoài ra script không kiểm ý «nhật ký có dòng lượt nhỏ trong khung» mà E10 ghi trong expected.

- **Lệnh đo nhận nhầm lượt nhỏ thành lượt đầy đủ, và có thể bỏ sót lượt đầy đủ**
  file: `pipeline/scripts/do-s06-cho-thanh-tin.mjs:36`
  severity: medium
  AC: AC-10
  source: conventions
  detail: `gioDayDu` lấy giờ phát biểu đầu tiên của tin có snapshot không phải `thu-duoi`. (1) `chonTinMoi` không lọc theo loại snapshot, nên lượt nhỏ chạy giữa bước nạp và bước transform của chotot-daily.sh cũng ghi tin của lượt thu đủ. (2) import-chotot ghi đè `snapshot_id` và `captured_at` khi thu lại, nên tin do lượt nhỏ ghi trước đó bị đếm như tin của lượt thu đủ. Cả hai làm lệch mốc. (3) Lượt đầy đủ không gặp tin thu đủ mới nào thì không để lại dấu, nên đo ngay sau nó vẫn có thể thoát 0. AC-10 đòi chứng minh số đến từ lượt nhỏ, đo cách lượt đầy đủ hơn 1 giờ; phép nhận này không bảo đảm. Bài kiểm chỉ gieo ca lượt thu đủ có tin mới.

- **Lệnh chấm E10 thiếu --tu nên luôn thoát 2, không bao giờ đo được**
  file: `_acceptance/config.yaml:517`
  severity: medium
  AC: AC-10
  source: bugs
  detail: `pl38_do` là `node pipeline/scripts/do-s06-cho-thanh-tin.mjs`, không có `--tu`. Trong main() của script, thiếu `--tu` thì `tu = null`, in câu «dùng: …» và `process.exit(2)` trước cả khi nối DB. E10 (AC-10) trong evals.yaml gọi đúng `config:executors.script.pl38_do` và không truyền thêm đối số, nên sau khi áp, chấm E10 theo cấu hình luôn ra lỗi «gọi sai». Nó không thể ra 0, 1 hay 3 dù máy thu chạy đúng. ap.md thì gọi đúng, có `--tu <mốc áp>`.

- **Hình 2 (fixture viết tay thay bên ghi): AC-6 không kiểm lượt nhỏ hay lượt đầy đủ có thật sự giữ khoá**
  file: `pipeline/tests/transform-chotot-khoa.itest.mjs:40`
  severity: high
  AC: AC-6
  source: measurement
  detail: E6 hứa: hai tiến trình thật, và «lượt đầy đủ gọi lúc lượt nhỏ giữ khoá thì chờ». Nhưng trong cả bốn ca, bên giữ khoá là một phiên test tự gõ `SELECT pg_advisory_lock(KHOA_S06)` (giuKhoa dòng 40–44, và `node -e` dòng 88–91). Không ca nào để chayLuotNho hay main() giữ khoá rồi cho bên kia gặp. Bản sao xin khoá xong nhả ngay, trước khi ghi, vẫn xanh cả bốn ca: lượt nhỏ và lượt đầy đủ khi đó ghi chồng nhau mà test không thấy. Bản sao đỏ duy nhất chỉ bỏ câu xin khoá của lượt nhỏ.

- **Hình 4 (không ghim thông điệp): chưa ca nào kiểm câu «chưa đủ mẫu» và mã thoát của lệnh đo**
  file: `pipeline/tests/do-s06-cho-thanh-tin.itest.mjs:45`
  severity: medium
  AC: AC-10
  source: measurement
  detail: AC-10 và E11 hứa lệnh «thoát khác 0 kèm «chưa đủ mẫu»». Test chỉ gọi hàm do_() và so trường `ma` = 3 (dòng 45, 49). Câu chữ và process.exit nằm trong main(), mà không ca nào chạy main(). Xoá câu in hoặc đổi process.exit(k.ma) thành exit(0) thì bộ này vẫn xanh. Ngoài ra ma = 3 gộp hai lý do (thiếu 20 tin, lượt đầy đủ vừa chạy).

- **Hình 5 (tuyên quét lớp, chỉ có một điểm): AC-3 chỉ so phát biểu của một trong bốn tin ngoài tập**
  file: `pipeline/tests/transform-chotot-phan-moi.itest.mjs:139`
  severity: medium
  AC: AC-3
  source: measurement
  detail: E3 hứa phát biểu của các dòng ngoài tập bằng nhau trước và sau. Bộ mồi có bốn tin ngoài tập (201, 202, 203, 204), nhưng `ngoai(x)` chỉ lọc chủ thể S06:203. Ba tin còn lại (cùng tài khoản với tin mới, là nơi dễ bị đụng nhất) chỉ được so bản ghi tin đã bỏ cột số và field_provenance, không so phát biểu. Cột nguồn gốc `field_provenance` của ba tin chỉ so với lượt đầy đủ, nên cũng không chứng minh chỉ khoá seller_phone đổi.

- **Hình 3 (không đo quan hệ): AC-5 không phân biệt «cũ nhất» với «list_id nhỏ nhất»**
  file: `pipeline/tests/transform-chotot-phan-moi.itest.mjs:201`
  severity: medium
  AC: AC-5
  source: measurement
  detail: Lời hứa là một thứ tự: 2.000 tin cũ nhất đi trước. Bộ mồi cho list_id (10000+i) và list_time (+i phút) cùng tăng, nên sắp theo thời gian hay theo list_id đều ra cùng tập. Bản sao đổi ORDER BY của chonTinMoi thành chỉ `s.list_id` vẫn xanh. Assert cũng chỉ kiểm một khoá '12000' vắng mặt.

- **Hình 5 (tuyên hai bảng, chỉ đo một): AC-4 chỉ so xmin của sale_offer_records**
  file: `pipeline/tests/transform-chotot-phan-moi.itest.mjs:190`
  severity: low
  AC: AC-4
  source: measurement
  detail: E4 hứa «0 dòng đổi ở hai bảng (so vân tay và xmin)». Hàm xmin() chỉ đọc sale_offer_records. Với field_assertions chỉ có chup(), vốn bỏ id, created_at và các dòng đã rút. Rút một phát biểu rồi ghi lại y hệt sẽ không bị thấy.

- **Hình 5 (tuyên ca «phân xử ném», mồi lại ném ở bước khác): AC-7 không có ca lỗi ở bước phân xử**
  file: `pipeline/tests/transform-chotot-khoa.itest.mjs:115`
  severity: low
  AC: AC-7
  source: measurement
  detail: E7 hứa lỗi cấy «phân xử ném qua trigger». Mồi phanXuNem đặt trigger BEFORE INSERT trên field_assertions, tức ném ở writeAssertions, trước resolveOffers. Lỗi ở phân xử hay gán số (khi phát biểu đã ghi) không được thử. Ca này cũng không kiểm r.ra chứa «pl38 cấy lỗi», chỉ đòi mã thoát khác 0, nên không chứng minh lượt hỏng vì lỗi đã cấy. Tương tự, ca «khoá dòng» dùng LOCK TABLE (khoá cả bảng), không phải khoá dòng như đã khai.

## Ngoài hợp đồng — người quyết ở Gate 2

Các lỗi dưới đây nằm ngoài phạm vi đã duyệt ở Cổng Phạm vi và CHƯA qua bác bỏ đối kháng — người quyết, máy không sửa và không chấm thứ máy không được sửa.

- **Trần 60 giây là trần mỗi câu SQL, không phải trần cả lượt như tờ áp ghi**
  Người dùng thấy gì: Một lượt xử lý tin nhỏ có thể chạy quá một phút mà không tự dừng, trong lúc đó lượt đầy đủ phải chờ. Người áp không nên tin rằng lệnh tự ngắt ở 60 giây.
  Căn cứ: Không mất dữ liệu, chỉ có thể làm lượt khác chờ lâu hơn, và sửa lời trong tờ áp thì rẻ.
  file: `pipeline/transform-chotot.mjs`
  severity: medium
  Đề xuất: known-limits

- **Mẫu p90 không loại tin cũ bị thu lại, nên có thể có thời gian âm**
  Người dùng thấy gì: Nếu một tin cũ bị thu lại, con số thời gian chờ có thể bị kéo thấp và trông tốt hơn thực tế. Hiện hiếm gặp.
  Căn cứ: Chỉ làm số đo đẹp hơn một chút trong ca hiếm, không ảnh hưởng dữ liệu người dùng thấy.
  file: `pipeline/scripts/do-s06-cho-thanh-tin.mjs`
  severity: low
  Đề xuất: known-limits

- **Lượt nhỏ không có trần 60 giây cho cả lượt; trần chỉ áp cho từng câu SQL**
  Người dùng thấy gì: Một lượt xử lý tin nhỏ có thể kéo dài nhiều phút mà vẫn ghi xong, làm lượt đầy đủ phải chờ theo. Ngưỡng dừng nêu trong tờ áp không tự chạy.
  Căn cứ: Không mất dữ liệu và chỉ gây chờ lâu, còn thêm trần cả lượt là việc lớn hơn lợi ích.
  file: `pipeline/transform-chotot.mjs`
  severity: medium
  Đề xuất: known-limits

⚠ Cụm ngoài vùng phủ: 2/12 lỗi rơi vào file không bộ đo nào phủ (_acceptance/config.yaml) — dừng và quyết: mở rộng hợp đồng hay rút phạm vi.
