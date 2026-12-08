# Review findings: offer-unit-gom-mot-lan (round 1)

## Trong hợp đồng

(không có)

## Ngoài hợp đồng — người quyết ở Gate 2

Các lỗi dưới đây nằm ngoài phạm vi đã duyệt ở Cổng Phạm vi và CHƯA qua bác bỏ đối kháng — người quyết, máy không sửa và không chấm thứ máy không được sửa.

- **Ghi chú đầu evals.yaml nói AC-5 (E6) chạy trên cụm dùng một lần, nhưng lệnh E6 lại ghim bản chép máy thu**
  Người dùng thấy gì: Chú thích trong hồ sơ nghiệm thu mô tả sai nơi chạy một phép kiểm. Người dùng cuối không thấy gì, chỉ người đọc hồ sơ có thể hiểu nhầm.
  Căn cứ: Chỉ sai chữ trong tài liệu nội bộ, không ảnh hưởng số liệu hay trang người dùng, và sửa sau rất rẻ.
  file: `_acceptance/offer-unit-gom-mot-lan/evals.yaml`
  severity: low
  Đề xuất: known-limits

- **Lệnh E2–E6 gắn cứng tên bản chép oneinvest_suite_oug0412 chỉ có trên M5**
  Người dùng thấy gì: Các phép kiểm nghiệm thu chỉ chạy lại được trên máy chấm đã dựng sẵn bản dữ liệu thử. Ở máy khác sẽ báo không đủ điều kiện đo, không chứng lại được.
  Căn cứ: Không mất dữ liệu và không đụng người dùng; chỉ khó chứng lại sau này, và có thể dựng lại bản dữ liệu thử khi cần.
  file: `_acceptance/offer-unit-gom-mot-lan/evals.yaml`
  severity: low
  Đề xuất: known-limits

- **db.sh khớp DATABASE_URL mà không cắt chuỗi truy vấn, khác that.sh và các probe .mjs**
  Người dùng thấy gì: Nếu địa chỉ DB thử có kèm tham số, phép kiểm có thể lặng lẽ chạy trên DB trống thay vì bản chép đã chỉ định. Chỉ ảnh hưởng người chấm, không ảnh hưởng người dùng.
  Căn cứ: Chỉ xảy ra khi người chấm dùng địa chỉ có tham số, hiện không dùng; không ảnh hưởng dữ liệu thật và dễ nhận ra khi chạy lại.
  file: `_acceptance/offer-unit-gom-mot-lan/probes/db.sh`
  severity: low
  Đề xuất: known-limits

- **db.sh view tự chạy thẳng trên bản chép khi DATABASE_URL trỏ oneinvest_suite_*, nhưng db-view.mjs đòi DB trống nên luôn thoát mã 2**
  Người dùng thấy gì: Trong một cấu hình môi trường nhất định, phép kiểm so sánh view trên DB trống sẽ báo không đủ điều kiện đo thay vì chạy. Không ảnh hưởng trang hay số liệu của người dùng.
  Căn cứ: Chỉ làm một phép kiểm dừng sớm trong môi trường chấm đặc biệt, không gây sai số liệu, và người chấm tự thấy lỗi rồi chạy lại được.
  file: `_acceptance/offer-unit-gom-mot-lan/probes/db.sh`
  severity: low
  Đề xuất: known-limits

- **db.sh ap báo «đạt» khi bộ test ghép 131 bỏ qua mọi ca vì DB không có dữ liệu toà, trục**
  Người dùng thấy gì: Một phép kiểm có thể báo đạt dù các ca test ghép tin bị bỏ qua khi chạy trên DB trống. Số liệu người dùng không bị ảnh hưởng.
  Căn cứ: Với cấu hình chấm hiện tại bản chép có dữ liệu nên các ca vẫn chạy; rủi ro chỉ là bằng chứng yếu hơn, không hại người dùng.
  file: `_acceptance/offer-unit-gom-mot-lan/probes/db.sh`
  severity: low
  Đề xuất: known-limits

- **Hình dạng 3: chỉ assert «chuỗi có mặt» trong khi tên test hứa một QUAN HỆ (hai bản view chỉ khác MATERIALIZED)**
  Người dùng thấy gì: Một test tự kiểm có tên hứa nhiều hơn điều nó thật sự kiểm. Điều hứa thật vẫn được kiểm ở chỗ khác nên người dùng không bị ảnh hưởng.
  Căn cứ: Điều được hứa đã có phép kiểm khác phủ, nên sửa thêm gần như không đem lại gì.
  file: `_acceptance/offer-unit-gom-mot-lan/probes/that-chung.test.mjs`
  severity: low
  Đề xuất: wont-fix

- **Hình dạng 4: so «quyền offer_unit giữ nguyên» chỉ có chiều âm, đối chứng dương chỉ phủ phần cột**
  Người dùng thấy gì: Phép kiểm xác nhận quyền truy cập bảng không đổi chưa được thử với trường hợp quyền bị đổi thật, nên chưa chứng minh nó biết báo đỏ. Chưa có dấu hiệu quyền thật bị đổi.
  Căn cứ: Thay đổi chỉ thêm chữ MATERIALIZED vào view nên khó làm đổi quyền; rủi ro thấp và bổ sung đối chứng sau là việc rẻ.
  file: `_acceptance/offer-unit-gom-mot-lan/probes/that.mjs`
  severity: low
  Đề xuất: known-limits

⚠ Cụm ngoài vùng phủ: 7/7 lỗi rơi vào file không bộ đo nào phủ (_acceptance/offer-unit-gom-mot-lan/evals.yaml, _acceptance/offer-unit-gom-mot-lan/probes/db.sh, _acceptance/offer-unit-gom-mot-lan/probes/that-chung.test.mjs, _acceptance/offer-unit-gom-mot-lan/probes/that.mjs) — dừng và quyết: mở rộng hợp đồng hay rút phạm vi.
