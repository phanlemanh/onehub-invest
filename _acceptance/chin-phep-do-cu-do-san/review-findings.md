# Review findings: chin-phep-do-cu-do-san (round 1)

## Trong hợp đồng

Không có.

## Ngoài hợp đồng — người quyết ở Gate 2

Các lỗi dưới đây nằm ngoài phạm vi đã duyệt ở Cổng Phạm vi và CHƯA qua bác bỏ đối kháng — người quyết, máy không sửa và không chấm thứ máy không được sửa.

- **Hai hồ sơ đã ký nay phụ thuộc pipeline/collect-s06-duoi.mjs và thư viện HT99 nhưng `paths` của eval không khai**
  Người dùng thấy gì: Sau này nếu ai đổi phần ghi bản thu, hai hồ sơ đã ký không tự được đánh dấu cần chấm lại. Phép đo của chúng có thể hỏng mà không ai biết cho tới lần chạy tay.
  Căn cứ: Không mất hay lộ dữ liệu và bổ sung sau rẻ, nhưng đây đúng kiểu đỏ sẵn âm thầm mà hàng này đi dọn nên cần ghi lại.
  file: `_acceptance/s06-thu-duoi-lich-va-chon-snapshot/evals.yaml`
  severity: medium
  Đề xuất: known-limits

- **E1 và E3 của HT99 chạy trên mã sản phẩm của cây hôm nay nhưng `paths` chỉ khai tệp probe**
  Người dùng thấy gì: Đổi cách cài lịch hay script chạy tuần về sau có thể làm phép đo hỏng trong khi hồ sơ vẫn được coi là còn mới.
  Căn cứ: Chỉ ảnh hưởng độ tươi của bằng chứng, không chạm dữ liệu người dùng, bổ sung sau rẻ.
  file: `_acceptance/chin-phep-do-cu-do-san/evals.yaml`
  severity: low
  Đề xuất: known-limits

- **Phép 12: vế «chỉ đọc» của do-lai-2012.mjs không còn đỏ được khi bộ thu ghi vào thư mục snapshot**
  Người dùng thấy gì: Nếu về sau bộ thu lỡ ghi thêm dữ liệu lúc chỉ được đọc, phép đo vẫn báo đạt và không ai được cảnh báo.
  Căn cứ: Hiện bộ thu không ghi như vậy nên chưa gây hại, nhưng đây là mất một lớp canh cho dữ liệu thu thật; sửa sau rẻ.
  file: `_acceptance/s01-luat-tuan-ghim-danh-sach/probes/do-lai-2012.mjs`
  severity: medium
  Đề xuất: known-limits

- **Dòng «du N dong kiem cua ban da ky» vẫn in đạt khi phép so thực ra bị bỏ qua**
  Người dùng thấy gì: Khi phép đo đã báo lỗi, nhật ký vẫn có thể ghi là đủ mọi dòng kiểm dù chưa so, dễ làm người đọc hiểu lầm.
  Căn cứ: Kết quả chung vẫn báo đỏ nên không lọt lỗi, người đọc chỉ cần xem dòng đỏ.
  file: `_acceptance/s06-thu-duoi-lich-va-chon-snapshot/probes/chon-nap.mjs`
  severity: low
  Đề xuất: wont-fix

- **Hình dạng 2 — bộ soát tên giả viết tay trả sai khuôn bản thật; ca «TU DIEN RONG» của phép 2 đi nhánh chỉ có cho bản giả**
  Người dùng thấy gì: Trường hợp danh sách tên nguồn thật bị rỗng chưa từng được thử đúng như khi chạy thật, nên có thể không được cảnh báo.
  Căn cứ: Liên quan tới việc canh lộ tên nguồn nhưng chỉ ở tình huống hiếm và chưa thấy lỗi thật; bổ sung ca thử sau không tốn nhiều.
  file: `_acceptance/chin-phep-do-cu-do-san/probes/lib/kho-tam.mjs`
  severity: medium
  Đề xuất: known-limits

- **Hình dạng 5 — E2 tuyên mỗi phép nhận đủ (a)(b)(c), phép 7 «soát ba loại tệp cấm», nhưng GAI chỉ là vài điểm-case**
  Người dùng thấy gì: Lời mô tả bằng chứng nói đã thử nhiều hơn thực tế: một số loại tệp cấm chưa từng được gài thử để xem phép đo có báo không.
  Căn cứ: Các phép này chỉ xác nhận lại phạm vi của hàng đã gộp, nên thiếu ca thử ít gây hại cho người dùng.
  file: `_acceptance/chin-phep-do-cu-do-san/probes/gai-loi-pham-vi.mjs`
  severity: medium
  Đề xuất: known-limits

- **Hình dạng 3 — «gọi chuyển đổi SAU bước nạp» chỉ so vị trí chữ với dòng báo in TRƯỚC khi nạp**
  Người dùng thấy gì: Nếu về sau bước chuyển đổi bị dời lên chạy trước khi nạp xong, phép đo vẫn báo đạt và tin mới có thể chậm xuất hiện một lượt.
  Căn cứ: Thứ tự hiện tại chưa bị đổi nên chưa có hại, nhưng phép đo hứa canh thứ tự này mà chưa canh được, người ký nên biết; siết sau rẻ.
  file: `_acceptance/chin-phep-do-cu-do-san/probes/lib/transform-gia.mjs`
  severity: medium
  Đề xuất: known-limits

- **Hình dạng 4 — dòng «chỉ đọc: … thư mục snapshot không đổi» của phép 12 nay không thể đỏ vì bộ thu, và không ca nào làm nó đỏ**
  Người dùng thấy gì: Dòng xác nhận bộ thu không ghi gì thêm nay luôn báo đạt, kể cả khi bộ thu có ghi.
  Căn cứ: Cùng một hạn chế với mục về vế chỉ đọc của phép này: chưa gây hại nhưng mất lớp canh dữ liệu thu, sửa sau rẻ.
  file: `_acceptance/s01-luat-tuan-ghim-danh-sach/probes/do-lai-2012.mjs`
  severity: medium
  Đề xuất: known-limits

- **Hình dạng 5 — «bước cài thử chạm lịch thật (cài, gỡ, sửa)» chỉ thử tệp plist; trạng thái nạp của launchctl không có ca nào**
  Người dùng thấy gì: Chưa có bằng chứng là phép đo sẽ báo khi bước cài thử bật hay tắt lịch thật mà không sửa tệp lịch.
  Căn cứ: Phép đo có nhìn vào trạng thái này, chỉ chưa được thử ngược; thêm ca thử sau rẻ.
  file: `_acceptance/chin-phep-do-cu-do-san/probes/lich-khong-doi.mjs`
  severity: medium
  Đề xuất: known-limits

- **Hình dạng 4 — «không dòng THIEU KET LUAN» (E7) là phép kiểm không thể đỏ với ô kết luận trống**
  Người dùng thấy gì: Một dòng trong bảng soát bỏ trống phần kết luận vẫn được tính là đã soát.
  Căn cứ: Chỉ ảnh hưởng bảng soát nội bộ, người đọc bảng nhìn thấy ô trống được, sửa sau rẻ; nhưng tiêu chí có nhắc kết luận nên người ký nên biết.
  file: `_acceptance/chin-phep-do-cu-do-san/evals.yaml`
  severity: medium
  Đề xuất: known-limits

- **Hình dạng 2 — máy thu giả của E14 viết tay bản thu và checkpoint theo khuôn bên đọc, không qua SnapshotWriter**
  Người dùng thấy gì: Nếu cách bộ thu lưu dữ liệu đổi, phép thử này vẫn báo đạt trên dữ liệu mẫu kiểu cũ.
  Căn cứ: Hậu quả nhẹ, không chạm dữ liệu thật, và phép đo chính vẫn chạy trên dữ liệu thật của máy thu.
  file: `_acceptance/chin-phep-do-cu-do-san/probes/do-lai-hai-chieu.mjs`
  severity: low
  Đề xuất: wont-fix

- **Hình dạng 4 — E4 hứa «đỏ khi mất một dòng kiểm» nhưng THIEU DONG KIEM không có ca đỏ nào**
  Người dùng thấy gì: Chưa có bằng chứng là phép đo sẽ báo khi ai đó bỏ bớt một mục kiểm đã ký.
  Căn cứ: Chỉ xảy ra khi có người sửa chính phép đo, việc đó vẫn qua soát; thêm ca thử sau rẻ.
  file: `_acceptance/chin-phep-do-cu-do-san/probes/lib/dong-kiem.mjs`
  severity: low
  Đề xuất: known-limits

- **Hình dạng 4 — nhánh kiểm mục Notes của E11 không có tự kiểm đỏ và chỉ soi chữ «AC-n» có mặt**
  Người dùng thấy gì: Phép đo chỉ kiểm ghi chú có nhắc tên tiêu chí, không kiểm ghi chú có nói đúng là tiêu chí đã đổi nghĩa.
  Căn cứ: Người ký đọc trực tiếp ghi chú được, còn kiểm ý nghĩa câu chữ bằng máy tốn hơn lợi ích.
  file: `_acceptance/chin-phep-do-cu-do-san/probes/ranh-gioi-hang.mjs`
  severity: low
  Đề xuất: wont-fix

## Phụ lục: dòng, nguồn và chi tiết kỹ thuật

t1 · `_acceptance/s06-thu-duoi-lich-va-chon-snapshot/evals.yaml:51` · medium · nguồn: conventions
chon-nap.mjs và bo-qua-hong.mjs nay gọi dungPhepDo(), hàm này import taoItemS06 và ghiSnapshot từ pipeline/collect-s06-duoi.mjs, và nạp ba thư viện ở probes/lib/ của HT99. `paths` của các eval ở hai hồ sơ s06 không khai các tệp này (diff chỉ đổi `expected`). Với `stale_scope: paths` và `repin_scope: diff`, đổi hàm ghi sẽ không làm hai hồ sơ cũ và làn ghim không chạy lại. Cần thêm collect-s06-duoi.mjs và probes/lib/** vào `paths`.

t2 · `_acceptance/chin-phep-do-cu-do-san/evals.yaml:10` · low · nguồn: conventions
E1 và E3 chạy trên script tuần, install-cron.sh, test cách ly và plist của cây hôm nay, nhưng `paths` chỉ liệt kê tệp dưới _acceptance/. Eval gốc E9 của s06-thu-duoi-lich-va-chon-snapshot khai đủ các tệp này; E1, E3 nên theo cùng mẫu.

t3 · `_acceptance/s01-luat-tuan-ghim-danh-sach/probes/do-lai-2012.mjs:117` · medium · nguồn: bugs
collect() nay nhận `snapshotRoot` là thư mục tạm gocLucDo, còn kiểm «chỉ đọc» (dòng 164-167) vẫn đếm thư mục của máy thu. Đối chứng trên bản chép tạm với máy thu giả: chèn lệnh tạo thư mục mới dưới snapshotRoot, bản phép ở ef37bcc6a đỏ dòng «chỉ đọc», bản đã sửa vẫn xanh. Cách sửa: so thêm danh sách mục trong gocLucDo/hanoi với banLucDo và thêm một ca gài lỗi vào E14.

t4 · `_acceptance/s06-thu-duoi-lich-va-chon-snapshot/probes/chon-nap.mjs:269` · low · nguồn: bugs
Khi đã có ca đỏ thì `thieu` bị gán rỗng nên dòng «du 32 dong kiem cua ban da ky» vẫn in đạt. bo-qua-hong.mjs có cùng mẫu. Nên in «không xét vì đã có ca đỏ».

t5 · `_acceptance/chin-phep-do-cu-do-san/probes/lib/kho-tam.mjs:39` · medium · nguồn: measurement
napTuDien giả trả mảng, bản thật (tin-soat.mjs dòng 53-93) trả đối tượng. soat-ten.sh dòng 19 có hai nhánh, nên ca rỗng chỉ chạy nhánh của bản giả. Bản thật có cửa ONEHUB_TIN_TU_DIEN_THU để nạp từ điển thử.

t6 · `_acceptance/chin-phep-do-cu-do-san/probes/gai-loi-pham-vi.mjs:25` · medium · nguồn: measurement
Phép 1, 3, 5, 10 không có ca (b), phép 2 không có ca (a). Phép 7 chỉ gài một tệp collector/, các bộ đếm sync_cloud_doi, plist, nap_lich, lenh_tai_khac, kho_tu_xa_trong_test không có ca đỏ. Dòng cuối không so số ca với số phải có.

t7 · `_acceptance/chin-phep-do-cu-do-san/probes/lib/transform-gia.mjs:23` · medium · nguồn: measurement
Dòng «nạp snapshot đuôi» được echo trước khi chạy import-chotot.mjs (thu-duoi-s06.sh dòng 385-386), nên chuyển bước chuyển đổi vào giữa vẫn qua. Không có ca đảo thứ tự hay gọi hai lần.

t8 · `_acceptance/s01-luat-tuan-ghim-danh-sach/probes/do-lai-2012.mjs:165` · medium · nguồn: measurement
Cùng gốc với t3: vế kiểm thứ tư đếm thư mục thật, không kiểm gocLucDo; CHI_DOC không nằm trong danh sách phải đỏ của ca nào ở do-lai-hai-chieu.mjs.

t9 · `_acceptance/chin-phep-do-cu-do-san/probes/lich-khong-doi.mjs:17` · medium · nguồn: measurement
Ba ca phá chỉ động tới plist; launchctl giả in danh sách cố định nên đổi trạng thái nạp chưa từng làm phép đỏ. install-cron.sh dòng 73-74 có lệnh bootout/bootstrap.

t10 · `_acceptance/chin-phep-do-cu-do-san/evals.yaml:59` · medium · nguồn: measurement
soat.mjs dòng 22 lấy kết luận bằng filter(Boolean) rồi pop(), ô trống bị bỏ và ô liền trước được lấy, nên chỉ ký tự «—» bị bắt. E8 không có ca xoá ô kết luận.

t11 · `_acceptance/chin-phep-do-cu-do-san/probes/do-lai-hai-chieu.mjs:28` · low · nguồn: measurement
ban() tự ghép thư mục bản thu và checkpoint, không manifest, không qua SnapshotWriter (collector/src/core/storage.ts).

t12 · `_acceptance/chin-phep-do-cu-do-san/probes/lib/dong-kiem.mjs:29` · low · nguồn: measurement
dot-bien-chon-nap.mjs chỉ phá script thu; không ca nào bỏ một lời gọi ok(...) để xem «THIEU DONG KIEM» có in.

t13 · `_acceptance/chin-phep-do-cu-do-san/probes/ranh-gioi-hang.mjs:35` · low · nguồn: measurement
Mảng tự kiểm (dòng 49-51) không có ca bỏ ghi chú; điều kiện chỉ đòi chuỗi «AC-n» xuất hiện trong đoạn chứa mã quyết định.

⚠ Cụm ngoài vùng phủ: 2/13 lỗi rơi vào file không bộ đo nào phủ (_acceptance/chin-phep-do-cu-do-san/evals.yaml) — dừng và quyết: mở rộng hợp đồng hay rút phạm vi.
