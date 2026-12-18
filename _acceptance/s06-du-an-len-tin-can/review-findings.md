# Review findings: s06-du-an-len-tin-can (round 1)

## Trong hợp đồng

- **Ca chiều đỏ AC-8 luôn hỏng: regex của assert.rejects không bao giờ khớp lỗi thật**
  file: `pipeline/tests/du-an-can.itest.mjs:371`
  severity: medium
  AC: AC-8
  source: bugs
  detail: Ca chiều đỏ gọi `assert.rejects(kiemCongTac(tep), /công tắc tắt|DS2-AC-8 công tắc tắt mà đổi ô/)`. Bản sao đột biến bỏ dòng kiểm công tắc, nên lượt đầu in «Stage A: điền dự án N căn · …» thay cho dòng «công tắc tắt». Phép assert đầu tiên bị hỏng là `assert.deepEqual(dongDuAn(r0.out), ["Stage A: dự án căn — công tắc tắt"], r0.out)` (dòng 341). Phép này truyền thông điệp tuỳ chỉnh là `r0.out`, nên `err.message` = toàn bộ stdout của resolve. Trong stdout đó không có dòng nào chứa «công tắc tắt»: dòng ấy chỉ do `dongDuAnCan` in ra khi `tat: true`, và bản đột biến đã bỏ nhánh đó. Thông điệp cũng không chứa «DS2-AC-8 công tắc tắt mà đổi ô», vì assert thứ hai không được chạy tới. Đã thử bằng Node: `assert.rejects` với RegExp so trên `String(err)` = «AssertionError [ERR_ASSERTION]: <stdout>», nên trả về «The input did not match the regular expression». Hệ quả: lệnh executor `ds2_can` (E1 E2 E3 E6 E8) đỏ ở đúng ca phải xanh, dù mã sản phẩm đúng. Cách sửa: đổi regex để khớp dòng «Stage A: điền dự án», hoặc bỏ tham số thông điệp `r0.out` ở dòng 341 để lỗi mang thông điệp mặc định có dấu vết dòng kỳ vọng.
  rationale: Phép kiểm công tắc của AC-8 là ca đỏ của lệnh chấm ds2_can; ca này luôn đỏ nên AC-8 không có bằng chứng xanh.

- **Assertion âm-tính-một-mình (hình dạng 4) và chiều đỏ không đi qua bộ đọc diff thật (hình dạng 2): thước ranh giới E4**
  file: `pipeline/scripts/du-an-can-ranh-gioi.mjs:84`
  severity: medium
  AC: AC-4
  source: measurement
  detail: Chiều xanh (dòng 104–110) chỉ kiểm `vp.length === 0`. Không có đối chứng dương nào cho thấy docDiff đã thật sự thấy các câu `UPDATE properties` có sẵn trong pipeline/lib/du-an-can.mjs, cũng không kiểm tepDoi có chứa tệp ấy. Nếu docDiff trả rỗng hay đọc sai đường dẫn, phép quét vẫn «sạch». Chiều đỏ `banPha` (dòng 84–98) không dựng «cây tạm» như AC-4 hứa: nó nối chuỗi viết tay vào `themTheoTep` trong bộ nhớ, đúng khuôn `quet` đọc, rồi gọi thẳng `quet`, bỏ qua `docDiff` (git diff -U0, cắt `+++ b/`, tệp chưa theo dõi). Vì thế lỗi ở tầng đọc diff không bao giờ làm chiều đỏ hỏng: bản phá luôn đỏ, kể cả khi bản thật bị quét rỗng.
  rationale: AC-4 nêu rõ chiều đỏ phải dựng cây tạm thêm câu ghi bảng cấm rồi phép quét nêu đúng tệp và bảng; bản hiện tại bỏ qua bộ đọc diff nên chưa đúng lời AC.

## Ngoài hợp đồng — người quyết ở Gate 2

Các lỗi dưới đây nằm ngoài phạm vi đã duyệt ở Cổng Phạm vi và CHƯA qua bác bỏ đối kháng — người quyết, máy không sửa và không chấm thứ máy không được sửa.

- **--doi-chung thoát 1 khi diff thật đã có vi phạm, trùng mã thoát của «đối chứng đạt»**
  Người dùng thấy gì: Khi bộ kiểm ranh giới tự chạy riêng, một lượt không đối chứng được có thể bị đọc nhầm là đạt. Khi chạy theo lệnh chấm chuẩn thì không bị nhầm.
  Căn cứ: Hậu quả nhẹ vì lệnh chấm chuẩn đã chặn ca này, không mất hay lộ dữ liệu, và sửa sau vẫn rẻ.
  file: `pipeline/scripts/du-an-can-ranh-gioi.mjs`
  severity: low
  Đề xuất: known-limits

- **--hai-phia (E7) đọc ~/.oneinvest/cloud.env vô điều kiện, bỏ qua token đã có trong biến môi trường**
  Người dùng thấy gì: Lệnh đo số căn có dự án ở hai phía báo lỗi thiếu tệp khi người chạy chỉ đặt khoá trong môi trường. Người vận hành chỉ cần tạo tệp khoá là chạy được.
  Căn cứ: Chỉ làm lệnh đo lỗi lúc chạy, người dùng tự gỡ được bằng cách tạo tệp cấu hình, không ảnh hưởng dữ liệu.
  file: `pipeline/scripts/do-du-an-can.mjs`
  severity: low
  Đề xuất: known-limits

- **Assertion âm-tính-một-mình, thông điệp không ghim (hình dạng 4): chiều đỏ AC-8 không đo «lượt đầu đổi ô»**
  Người dùng thấy gì: Bài thử có thể coi là đạt dù bản phá không thật sự đổi ô dữ liệu, nên khả năng bắt lỗi công tắc yếu hơn lời hứa.
  Căn cứ: Chỉ làm bài thử bắt lỗi kém hơn, sản phẩm vẫn đúng và không có dữ liệu nào bị sai hay lộ.
  file: `pipeline/tests/du-an-can.itest.mjs`
  severity: medium
  Đề xuất: known-limits

- **Tuyên quét lớp nhưng chỉ có điểm-case (hình dạng 5): chiều đỏ AC-1 chỉ ghim ô đầu tiên hỏng**
  Người dùng thấy gì: Khi phá luật chọn dự án, bài thử chỉ báo ô hỏng đầu tiên, nên một số ô có thể hỏng mà không ai thấy ngay.
  Căn cứ: Chỉ giảm độ phủ của bài thử, sản phẩm không sai và không ảnh hưởng người dùng.
  file: `pipeline/tests/du-an-can.itest.mjs`
  severity: medium
  Đề xuất: known-limits

- **Assertion âm-tính-một-mình, không đối chứng dương (hình dạng 4): soát tên nguồn AC-6 trống rỗng**
  Người dùng thấy gì: Phép kiểm che tên nguồn thật khi đưa dữ liệu lên cloud chưa được chứng minh là bắt được lỗi, nên kết quả sạch chưa nói chắc điều gì.
  Căn cứ: Dữ liệu cấy không chứa tên nguồn nên không có rò rỉ thực tế; chỉ là bằng chứng yếu, bổ sung sau rẻ.
  file: `pipeline/tests/du-an-can.itest.mjs`
  severity: low
  Đề xuất: known-limits

## Chưa adversarial-verify (refuter chết)

Cụm ngoài vùng phủ: cluster: n-a (không đo được — không eval nào khai paths, hoặc dưới ngưỡng cụm).
