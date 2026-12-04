# Review findings: khoa-gom-hai-tang (round 1)

## Trong hợp đồng

- **Chiều đỏ 3 của thuoc.sh báo «đạt» giả khi bước cấy tên nguồn bị lỗi (ID rỗng)**
  AC: AC-9
  file: `_acceptance/khoa-gom-hai-tang/probes/thuoc.sh:41`
  severity: medium
  source: bugs
  detail: Đoạn `node -e` cấy tên nguồn (dòng 36-40) không có bước kiểm mã thoát. Có hai trường hợp làm nó hỏng: source_registry không có real_name cho S03, khi đó `r.rows[0].real_name` ném lỗi; hoặc không đọc được payload. Lúc đó promise bị từ chối không ai bắt, cay.txt rỗng, và mau3 không có payload.json. Tiếp theo CHAM chạy trên mau3 và chết vì readFileSync ném lỗi, stack trace ghi vào d3.txt. Dòng 43 chạy `grep -qF "$ID"` với ID rỗng. Mẫu rỗng khớp mọi dòng, nên probe in «đạt: tên nguồn cấy bị bắt ở » và không đặt RC=1. Thước quét tên nguồn được tính là đã chứng chiều đỏ dù chưa cấy gì. Các probe khác (phan-khu.sh, duong-noi.sh) đều có `[ -z "$ID" ]`, riêng thuoc.sh thiếu bước chặn này.
  rationale: AC-9 đòi lệnh quét đỏ khi cấy tên nguồn vào payload; probe báo đạt giả khi chưa cấy gì nên chiều đỏ này không được chứng.

- **gt5-phan-khu.mjs tính bài đã mất khỏi tin sống là một «tin mới» riêng, nên đếm là tách đúng**
  AC: AC-5
  file: `_acceptance/khoa-gom-hai-tang/probes/gt5-phan-khu.mjs:38`
  severity: medium
  source: bugs
  detail: Dòng 38 gán `o = tinMoi.get(b.post_id) ?? \`(không còn: ${b.post_id})\``. Mỗi bài không còn nằm trong tin S03 nào đang sống tạo ra một khoá giả riêng. Dòng 47 lấy `soTin >= 2 && !gop.length` làm điều kiện đạt. Vì vậy một tin đóng băng có hai bài nêu hai phân khu khác nhau vẫn được tính `dat++` và không in ĐỎ, kể cả khi cả hai bài đã rơi khỏi tin sống (confidence low, nhãn rổ hay quảng cáo, lỗi transform), hoặc khi một bài ở tin X còn bài kia biến mất. Đây là pass giả của AC-5: điều probe kiểm là bài của hai phân khu nằm ở ≥ 2 tin mới, nhưng bài đã mất thì không nằm trong tin nào. Cần đếm riêng các bài «không còn» và không cho chúng góp vào soTin, hoặc coi đó là đỏ.
  rationale: AC-5 đòi mỗi tin trong danh sách đóng băng tách thành ít nhất hai tin thật; bài đã mất được đếm như tin riêng làm pass giả.

- **Hình dạng 5 — Khai ma trận lặp «cả hai nhánh phường và diện tích» nhưng chỉ có một ô điểm trùng lặp**
  AC: AC-3
  file: `pipeline/scripts/gom-tin-hai-tang.test.mjs:93`
  severity: medium
  source: measurement
  detail: E3 (evals.yaml) hứa bảy ô khác-một-trường «lặp ở cả hai nhánh phường và diện tích». Test chỉ có vòng KHAC_MOT_TRUONG chạy một lần (dòng 88-90), cộng ô dòng 93 «nhánh đủ phường + diện tích… khác người». Ô này có đầu vào giống hệt AC-2 ô 4 (dòng 67: `bai({sender:"u1"}), bai({sender:"u2"})`). Hàm `bai()` không có trường phường nào, và gom-tin-hai-tang.mjs không có nhánh phường. Không có ma trận viết trước cho nhánh thứ hai, nên số assert không bằng số ô đã khai. E4 cũng khai «ma trận trường thiếu × số ứng viên × cửa sổ × độ giống, một assert mỗi ô» nhưng test chỉ có các ca điểm rời, và dòng 113-117 dồn ba ô vào một test.
  rationale: AC-3 đòi mỗi ô khác-một-trường được kiểm ở cả hai nhánh, một assert mỗi ô, nhưng test chỉ có một lượt.

## Ngoài hợp đồng — người quyết ở Gate 2

Các lỗi dưới đây nằm ngoài phạm vi đã duyệt ở Cổng Phạm vi và CHƯA qua bác bỏ đối kháng — người quyết, máy không sửa và không chấm thứ máy không được sửa.

- **Hình dạng 2 — Fixture viết tay đúng khuôn bên đọc: trường `dangBai` (AC-8) không bên ghi nào sinh ra**
  Người dùng thấy gì: Tin rao dạng rổ hàng chưa được chặn gộp trên đường chạy thật cho tới khi phần gắn nhãn dạng bài được nối vào. Người dùng có thể vẫn thấy tin nhiều căn bị gộp chung.
  Căn cứ: Hậu quả vừa phải, chỉ làm tin gộp chưa đẹp, không mất dữ liệu và công tắc còn tắt nên chưa lộ ra; việc nối nhãn là một hàng riêng.
  file: `pipeline/scripts/gom-tin-hai-tang.test.mjs`
  severity: high
  Đề xuất: new-contract

- **Hình dạng 2 — Fixture viết tay, trái với khai trong evals.yaml «rút từ bài thật»**
  Người dùng thấy gì: Bộ kiểm chưa bắt được trường hợp bài thật có khuôn khác dữ liệu dựng tay, nên một số lỗi gom tin có thể lọt qua mà vẫn báo xanh.
  Căn cứ: Không ảnh hưởng người dùng trực tiếp, chỉ làm độ tin cậy của bộ kiểm thấp hơn khai báo; ghi lại rồi bổ sung sau với giá rẻ.
  file: `_acceptance/khoa-gom-hai-tang/evals.yaml`
  severity: medium
  Đề xuất: known-limits

- **Hình dạng 4 — Assert so hai đầu ra với nhau, không đối chứng dương (hai nút trùng tên)**
  Người dùng thấy gì: Nếu từ điển phân khu hỏng, bộ kiểm vẫn có thể báo đạt cho các dự án có hai tên viết khác nhau của cùng một phân khu.
  Căn cứ: Rủi ro thấp vì các ô khác vẫn ghim kết quả đúng; sửa sau rẻ và không mất dữ liệu.
  file: `pipeline/scripts/gom-tin-phan-khu.test.mjs`
  severity: medium
  Đề xuất: known-limits

- **Hình dạng 5 — E8 khai một test không có trong bộ test (silver_labels)**
  Người dùng thấy gì: Chưa có phép thử nào xác nhận kết quả đọc của model không ảnh hưởng việc gom tin, dù thiết kế đã chủ ý tách ra.
  Căn cứ: Nhẹ, vì hàm khoá không nhận dữ liệu model nên khả năng sai thấp; bổ sung phép thử sau rất rẻ.
  file: `_acceptance/khoa-gom-hai-tang/evals.yaml`
  severity: low
  Đề xuất: known-limits

- **Hình dạng 1 — Đo chữ câu SQL thay vì đầu ra của câu đọc từ điển**
  Người dùng thấy gì: Bộ kiểm chỉ soi chữ trong câu truy vấn nên một câu đọc sai dòng vẫn có thể qua, làm danh sách phân khu lấy từ danh bạ lệch.
  Căn cứ: Hậu quả nhẹ và có lớp kiểm trên bản chép dữ liệu thật ở AC-5 bắt lại; sửa sau rẻ.
  file: `pipeline/scripts/gom-tin-phan-khu.test.mjs`
  severity: low
  Đề xuất: known-limits

## Chưa adversarial-verify (refuter chết)

⚠ Cụm ngoài vùng phủ: 4/8 lỗi rơi vào file không bộ đo nào phủ (_acceptance/khoa-gom-hai-tang/probes/thuoc.sh, _acceptance/khoa-gom-hai-tang/probes/gt5-phan-khu.mjs, _acceptance/khoa-gom-hai-tang/evals.yaml) — dừng và quyết: mở rộng hợp đồng hay rút phạm vi.
