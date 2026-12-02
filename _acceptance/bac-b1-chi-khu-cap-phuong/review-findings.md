## Trong hợp đồng

- **E6 không đo câu đơn vị DO1 thật, nên trần thời gian của AC-6 chưa được kiểm cho phần CORE_SQL đã đổi**
  file: `_acceptance/bac-b1-chi-khu-cap-phuong/probes/may-thu.mjs:32`
  severity: medium
  AC: AC-6
  source: conventions
  detail: AC-6 đòi đo «câu đơn vị DO1», tức câu trong `donViHienTai` của pipeline/do-hang-ngay.mjs. Câu thật gom từng tin của mỗi đơn vị qua `sale_offers o WHERE o.offer_id = ANY (d.offer_ids)` và chạy CORE_SQL, nay có thêm EXISTS trên areas cho mỗi tin. Thăm dò lại tự viết `SELECT count(*) FROM data_level_units() d, LATERAL (SELECT EXISTS(...)) x`. Câu này không đọc sale_offers theo offer_ids, không có CORE_SQL, và không dùng cột x nên Postgres có thể bỏ qua EXISTS. Nó giống hệt nhau ở cả hai bản cũ và mới, nên chi phí của EXISTS mới trong CORE_SQL không bao giờ vào phép so. số-chay-thu.md cho thấy điều này: «câu đơn vị DO1» 2237 → 3348 ms, gần trùng data_level_units 2236 → 3333 ms. Nếu câu DO1 thật chậm quá 60% hay 1,5 giây thì E6 vẫn in KHỚP. Hướng sửa: gọi `donViHienTai` thật, với `core-luat-cu` cho bản 056.

- **E6 đo «câu đơn vị DO1» nhưng câu thử không chạy phần SQL mới của DO1**
  file: `_acceptance/bac-b1-chi-khu-cap-phuong/probes/may-thu.mjs:30`
  severity: medium
  AC: AC-6
  source: bugs
  detail: Câu DO1 trong probe là `SELECT count(*) FROM data_level_units() d, LATERAL (SELECT EXISTS (...)) x`. Không chỗ nào dùng kết quả x, nên PostgreSQL bỏ luôn phần EXISTS. Số đo khớp với điều này: data_level_units 2236/3333 ms, câu DO1 2237/3348 ms, gần như trùng. Câu thật trong donViHienTai chạy CORE_SQL (EXISTS areas cho từng tin, cộng bool_and, jsonb_agg), và probe không đụng tới. Hai nhánh «cũ» và «mới» còn dùng cùng một chuỗi SQL, nên thay đổi của CORE_SQL không hề được so. AC-6 hứa câu này không chậm quá 60% và 1,5 giây, nhưng dòng «câu đơn vị DO1 | 49,7%» trong so-chay-thu.md không chứng minh được điều đó: DO1 thật chậm bao nhiêu thì probe vẫn xanh.

- **Hình dạng 1 (đo vật thay thế, không đo đầu ra): E6 ghi «câu đơn vị DO1» nhưng đo một câu viết tay**
  file: `_acceptance/bac-b1-chi-khu-cap-phuong/probes/may-thu.mjs:30`
  severity: medium
  AC: AC-6
  source: measurement
  detail: E6 hứa đo thời gian câu đơn vị DO1. Hằng DO1 không lấy từ donViHienTai hay CORE_SQL của pipeline/do-hang-ngay.mjs. Nó là `SELECT count(*) FROM data_level_units() d, LATERAL (SELECT EXISTS (...)) x`. Câu này không có jsonb_build_object, không nối offer_ids với sale_offers, không có unnest field_provenance. Cột của x không được dùng, nên Postgres có thể bỏ luôn phép EXISTS. Vòng cũ/mới chỉ đổi thân hàm SQL, còn câu DO1 giữ nguyên, nên thay đổi CORE_SQL của nhánh không được đo. CORE_SQL thật chậm đi bao nhiêu thì dòng này vẫn đạt trần 60% và 1500 ms.

- **Hình dạng 5 (tuyên quét lớp, thiếu ô): E4 hứa «không khu vực» nhưng ma trận không có tin nào như vậy**
  file: `pipeline/tests/bac-b1-khu-cap-phuong.itest.mjs:49`
  severity: low
  AC: AC-4
  source: measurement
  detail: Expected của E4 nói đơn vị khu cấp tỉnh hay không khu vực không mang cờ area_id đúng. Năm tin cấy chỉ dùng PHUONG và TINH, không tin nào có area_id NULL, rỗng, mã lạ hay quốc gia. kiemCore lặp theo các tin có sẵn và không ghim số phần tử. Vì vậy nửa «không khu vực» của lời hứa chưa được đo qua donViHienTai. kiemBac và kiem610 dùng chung ma trận này nên cũng thiếu ô đó.

## Ngoài hợp đồng — người quyết ở Gate 2

Các lỗi dưới đây nằm ngoài phạm vi đã duyệt ở Cổng Phạm vi và CHƯA qua bác bỏ đối kháng — người quyết, máy không sửa và không chấm thứ máy không được sửa.

- **kiem-sau.sql câu 5 lọc theo ngày UTC, trong khi DO1 ghi ngày giờ Việt Nam: có thể ra rỗng dù áp đúng**
  Người dùng thấy gì: Nếu người áp chạy vào khoảng 1–7 giờ sáng giờ Việt Nam, bước kiểm sau có thể không thấy dòng vừa ghi và báo lệch, khiến người áp lùi thay đổi một cách oan.
  Căn cứ: Chỉ xảy ra trong một khung giờ hẹp và người áp chọn được giờ áp, nên ghi lại để tránh giờ đó là đủ.
  file: `_acceptance/bac-b1-chi-khu-cap-phuong/ap-may-thu/kiem-sau.sql`
  severity: medium
  Đề xuất: known-limits

- **Mốc số ghi sẵn trong hồ sơ áp lệch với so-chay-thu.md**
  Người dùng thấy gì: Hồ sơ áp ghi hai bộ số chạy thử khác nhau, người áp có thể không biết nên so số thật với bộ nào và dừng nhầm hoặc bỏ sót lệch.
  Căn cứ: Chỉ là chú thích sai số, không đổi dữ liệu, người áp tự đối chiếu được; sửa rẻ nhưng không gây mất dữ liệu.
  file: `_acceptance/bac-b1-chi-khu-cap-phuong/ap-may-thu/kiem-sau.sql`
  severity: low
  Đề xuất: known-limits

- **pham-vi.sh (E6 của chi-so-muc-gan) đang đỏ trên HEAD vì nhánh này thêm migration 146**
  Người dùng thấy gì: Một phép kiểm phạm vi của hàng mức gắn báo đỏ vì nhánh chứa thêm việc hợp lệ của hàng khác; người dùng cuối không bị ảnh hưởng.
  Căn cứ: Phép kiểm tự hết đỏ khi hàng mức gắn gộp vào main trước, không ảnh hưởng người dùng.
  file: `_acceptance/chi-so-muc-gan/probes/pham-vi.sh`
  severity: medium
  Đề xuất: known-limits

- **Cảnh báo ghi «N ô tụt» nhưng đếm số cặp (ô, mức), nên một ô bị đếm nhiều lần**
  Người dùng thấy gì: Màn chất lượng có thể báo số ô bị tụt nhiều hơn thực tế, làm người vận hành tưởng sự cố rộng hơn.
  Căn cứ: Số báo sai chỉ làm người xem lo thừa, không mất dữ liệu, nhưng nên sửa trong hàng của khung Mức gắn.
  file: `app/src/components/ops/quality/muc-gan-bang.tsx`
  severity: medium
  Đề xuất: new-contract

- **Chạy bù `--ngay` cho ngày cũ làm mất dòng lịch sử, và khung hiện nhầm ngày cũ**
  Người dùng thấy gì: Khi chạy bù một ngày cũ, dòng lịch sử có thể bị xoá âm thầm ở lượt kế, làm cảnh báo tụt khó phát hiện hoặc khung hiện số của ngày cũ.
  Căn cứ: Chỉ xảy ra khi chạy bù thủ công, ít gặp, dữ liệu gốc không mất và chạy lại được.
  file: `pipeline/do-hang-ngay.mjs`
  severity: low
  Đề xuất: known-limits

- **Khi phải ẩn chi tiết, khung «Mức gắn» báo sai là nguồn không có tin**
  Người dùng thấy gì: Khi chi tiết bị ẩn hoặc đọc lỗi, màn hiện như nguồn không có tin nào, người xem hiểu nhầm số liệu bằng không.
  Căn cứ: Gây hiểu nhầm nhưng chỉ ở màn Ops, tải lại xem được số thật; sửa nằm trong hàng khung Mức gắn.
  file: `app/src/lib/do-hang-ngay.ts`
  severity: low
  Đề xuất: new-contract

- **E6 so nhiều lần đếm trên DB đang chạy mà không cố định ảnh dữ liệu, có thể báo LỆCH oan**
  Người dùng thấy gì: Nếu bộ nạp đang chạy lúc đo, phép kiểm có thể báo lệch dù thay đổi đúng, khiến người áp dừng và đo lại.
  Căn cứ: Lỗi báo oan là an toàn, chỉ tốn thời gian chạy lại; chạy dưới khoá nên hiếm xảy ra.
  file: `_acceptance/bac-b1-chi-khu-cap-phuong/probes/may-thu.mjs`
  severity: low
  Đề xuất: known-limits

- **Hình dạng 4 (chỉ kiểm âm, không có đối chứng dương): «0 đối tượng phụ thuộc» của DA14B-AC-5**
  Người dùng thấy gì: Bài kiểm có thể không phát hiện nếu sau này có chỉ mục hay view phụ thuộc vào hàm bậc, và việc đổi hàm sẽ gặp lỗi lúc áp.
  Căn cứ: Rủi ro thấp vì hiện không có đối tượng phụ thuộc, lỗi nếu có sẽ hiện ngay lúc áp và lùi được.
  file: `pipeline/tests/bac-b1-khu-cap-phuong.itest.mjs`
  severity: medium
  Đề xuất: known-limits

- **Hình dạng 3 (kiểm chuỗi có mặt): E9 hứa «README chứa đúng lệnh áp» nhưng chỉ tìm đường dẫn tệp**
  Người dùng thấy gì: Hướng dẫn áp có thể ghi sai lệnh mà bài kiểm vẫn xanh, người áp phải tự đọc kỹ.
  Căn cứ: Người áp đọc README trước khi chạy và có bước sao lưu, cách lùi, nên hậu quả nhẹ.
  file: `pipeline/tests/bac-b1-khu-cap-phuong.itest.mjs`
  severity: low
  Đề xuất: known-limits

- **Hình dạng 3 (kỳ vọng lấy từ chính renderer): phần trăm mong đợi tính bằng tyLeO của component, đột biến lại sửa thước (đã ghi ở vòng 1, vẫn còn)**
  Người dùng thấy gì: Phần trăm trên khung Mức gắn có thể sai mà bài kiểm vẫn xanh vì dùng cùng công thức với màn hình.
  Căn cứ: Chỉ là độ chặt của bài kiểm ở màn Ops, số sai nếu có sẽ thấy ngay khi đối chiếu tay.
  file: `app/tests/muc-gan.test.tsx`
  severity: medium
  Đề xuất: known-limits

- **Hình dạng 2 (fixture viết tay đúng khuôn bên đọc): lịch sử do1-muc-gan cấy bằng JSON viết tay (đã ghi ở vòng 1, vẫn còn)**
  Người dùng thấy gì: Nếu cách ghi lịch sử đổi, dữ liệu mẫu trong bài kiểm không đổi theo nên có thể không phát hiện lệch khuôn.
  Căn cứ: Không ảnh hưởng người dùng, chỉ làm bài kiểm kém nhạy; sửa có thể để hàng sau.
  file: `pipeline/tests/muc-gan.itest.mjs`
  severity: medium
  Đề xuất: known-limits

- **Hình dạng 1 (đo mã nguồn, không đo đầu ra): trạng thái lỗi «có Thử lại» kiểm bằng regex trên page.tsx (đã ghi ở vòng 1, vẫn còn)**
  Người dùng thấy gì: Nút Thử lại khi khung số mức gắn lỗi có thể mất mà bài kiểm vẫn xanh, người dùng gặp lỗi không bấm thử lại được.
  Căn cứ: Người dùng tải lại trang là xử lý được, chỉ ở màn Ops, không mất dữ liệu.
  file: `app/tests/muc-gan.test.tsx`
  severity: low
  Đề xuất: known-limits

## Chưa adversarial-verify (refuter chết)

⚠ Cụm ngoài vùng phủ: 6/16 lỗi rơi vào file không bộ đo nào phủ (_acceptance/chi-so-muc-gan/probes/pham-vi.sh, app/src/components/ops/quality/muc-gan-bang.tsx, app/src/lib/do-hang-ngay.ts, app/tests/muc-gan.test.tsx, pipeline/tests/muc-gan.itest.mjs) — dừng và quyết: mở rộng hợp đồng hay rút phạm vi.
