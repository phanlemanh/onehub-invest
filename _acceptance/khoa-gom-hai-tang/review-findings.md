## Trong hợp đồng

- **E8 chạy lệnh trần `node dang-bai.mjs` không có DB lượt, nên probe luôn từ chối và thoát 2**
  AC: AC-8
  file: `_acceptance/khoa-gom-hai-tang/evals.yaml:85`
  severity: high
  source: bugs
  detail: Commit 83bc1173d đổi E8 sang `cmd: node _acceptance/khoa-gom-hai-tang/probes/dang-bai.mjs`, và s4-args.json của vòng 6 cũng mang đúng lệnh này. Probe dang-bai.mjs chỉ nhận DATABASE_URL trỏ tới DB tên `oneinvest_suite_*` hoặc `oneinvest_gt5_*`. Tên DB lấy bằng `URL_.replace(...).split("/").pop()`; DB khác tên đó thì in «từ chối» rồi `process.exit(2)`. Đầu tệp probe ghi rõ cách chạy là `db/db-thu.sh oneinvest_suite_<x> --chay node <tệp này>`, nhưng lệnh trong eval không bọc db-thu.sh. Lệnh cũng không tự dựng bản chép như các eval khác (E1, E5, E7, E9, E10 đều qua dung_thu với GT5_NGUON=oneinvest_may_thu). Tác tử chấm không nhận biến môi trường của phiên (db/db-thu.sh có ghi chú điều này), nên DATABASE_URL vắng hoặc trỏ DB chung. Kết quả là E8 ở vòng 6 thoát 2 (BLOCKED hoặc đỏ) mà không đo gì. Phép đối chứng dương (số bài rổ hàng và quảng cáo phải lớn hơn 0) cần dữ liệu thật, nên DB phải chép từ máy thu. Cách sửa: `GT5_NGUON`/`DB_THU_NGUON=oneinvest_may_thu bash db/db-thu.sh oneinvest_suite_gt5e8 --chay node _acceptance/khoa-gom-hai-tang/probes/dang-bai.mjs`.
  rationale: E8 là bằng chứng của AC-8 (dạng bài khác mot_can không gộp); lệnh thoát 2 mà không đo gì nên AC-8 không được chứng.

- **Hình dạng 2 — fixture viết tay đúng khuôn bên đọc: ô «loại» của AC-3 dựng trạng thái bộ ghi thật không bao giờ sinh**
  AC: AC-3
  file: `pipeline/scripts/gom-tin-hai-tang.test.mjs:44`
  severity: medium
  source: measurement
  detail: Hàm bai() (dòng 15–19) tự gán kind, priceVnd, bedrooms, areaM2, unit, phones vào đúng khuôn mà gomHaiTang đọc. Bài không đi qua parsePost, docBaiS03 hay suyLoaiBaiS03. Trong khi đó evals.yaml dòng 5 viết «Test đơn vị chạy trên fixture rút từ bài thật … không fixture viết tay đúng khuôn bên đọc», và E2 viết «bài rút từ bài thật». Bằng chứng cụ thể: ô KHAC_MOT_TRUONG «loại» (dòng 44) đặt { kind: "rent_lt", gia: 3.2e9, text: "Cho thuê căn Origami S1006 2pn 69m2 giá 3,2 tỷ" }. Chạy đường thật docBaiS03 → suyLoaiBaiS03 trên đúng chữ này cho kind = "sale", vì chinhLoaiThueTy đổi tin thuê từ 1 tỷ không ghi /tháng thành tin bán. Như vậy ở pipeline thật, hai bài của ô này cùng loại «sale» và sẽ ra 1 tin, còn test khẳng định «2 tin» trên một trạng thái bộ ghi không sinh ra được. Các trường khác (pn, dt, unit luôn null) cũng gán tay, độc lập với chữ, nên ma trận AC-2, AC-3, AC-4 không chứng được khoá gom đúng trên đầu ra của parser.
  rationale: Ô «loại» của AC-3 khẳng định hai tin trên trạng thái mà đường thật cho ra một tin, nên AC-3 không được chứng trên đầu ra thật.

- **Hình dạng 4 (kèm 2) — assert âm một mình: «model không vào khoá» tiêm silver_labels vào một khoá không ai ghi, không ai đọc**
  AC: AC-8
  file: `pipeline/scripts/gom-tin-hai-tang.test.mjs:181`
  severity: medium
  source: measurement
  detail: Test «GT5-AC-8 bài có và không có bản đọc model ra cùng tin» (dòng 181–186) gắn bản đọc model vào post.silver_labels qua tham số `silver` của bai() (dòng 18), rồi assert hai lần gom ra cùng đầu tin. Grep cho thấy gom-tin-hai-tang.mjs và transform-zalo.mjs đều không nhắc tới silver_labels: không bộ ghi nào đặt khoá này lên bài, và gomHaiTang không đọc nó. Vì vậy assert không thể đỏ dù model có vào khoá qua đường thật, ví dụ các trường do model đọc (kind, bedrooms, areaM2) đi vào qua bài ảnh GT9. Test không có đối chứng dương (một bản đột biến cho gom đọc trường model thì phải đỏ). Thế mà E8 trong evals.yaml dẫn đúng test này làm bằng chứng «Model không vào khoá: test hàm thuần (ham-gom.sh) gom cùng bộ bài có và không có silver_labels ra cùng tin».
  rationale: AC-8 nêu rõ model không vào khoá; assert này không thể đỏ nên không chứng được điều đó.

- **Hình dạng 5 — hồ sơ hứa ma trận lối B, test chỉ có các ca điểm trên một tập trường thiếu**
  AC: AC-4
  file: `pipeline/scripts/gom-tin-hai-tang.test.mjs:152`
  severity: medium
  source: measurement
  detail: E4 trong evals.yaml hứa «Ma trận lối B (Hỏi-6): cùng thiếu đúng các trường × trường có mặt × giá × loại × người × cửa sổ × ngưỡng 0,3». Phần lối B của test (dòng 152–170) gồm khoảng 12 ca điểm viết tay, mỗi ca đổi một chiều. Gần như tất cả dùng thue() với dt: null, tức chỉ có tập trường thiếu {diện tích}. Chỉ dòng 165 chạm phân khu, và dòng 157 chạm một tập thiếu khác. Không có ma trận tích viết trước và số assert không bằng số ô như mẫu P105. Ma trận 48 ô ở dòng 103–116 chỉ phủ luật «nhập vào tin đầy đủ», không phủ lối B. Các tập thiếu {pn}, {pk}, {ma} và tổ hợp của chúng chưa được đo ở lối B.
  rationale: AC-4 đòi ma trận lối B, một assert mỗi ô; test chỉ có vài ca điểm trên một tập trường thiếu.

## Ngoài hợp đồng — người quyết ở Gate 2

Các lỗi dưới đây nằm ngoài phạm vi đã duyệt ở Cổng Phạm vi và CHƯA qua bác bỏ đối kháng — người quyết, máy không sửa và không chấm thứ máy không được sửa.

- **DB oneinvest_gt5_bat_* của E7, E9 ghi sổ dưới pid của cong-tac.sh con; tiến trình con thoát thì lượt `quet` khác xoá DB đang dùng**
  Người dùng thấy gì: Khi chấm nhiều bài đo cùng lúc, một bài có thể xoá nhầm dữ liệu thử của bài khác và làm lượt chấm đó hỏng giữa chừng. Người dùng thật không bị ảnh hưởng.
  Căn cứ: Chỉ làm hỏng lượt chấm nội bộ, không động tới dữ liệu thật, chạy lại là xong.
  file: `_acceptance/khoa-gom-hai-tang/probes/dung-thu.sh`
  severity: medium
  Đề xuất: known-limits

- **Bảng đổi theo bài được ghi ra tệp trước khi giao dịch lượt nạp COMMIT**
  Người dùng thấy gì: Nếu lượt nạp lỗi giữa chừng và bị hoàn tác, bảng đổi mã tin vẫn nằm lại như thể đã áp, dễ làm người đọc sổ hiểu nhầm. Dữ liệu tin không bị đổi.
  Căn cứ: Chỉ gây hiểu nhầm khi đọc tệp sau một lượt lỗi, dữ liệu không mất, người vận hành tự nhận ra được từ log lỗi.
  file: `pipeline/transform-zalo.mjs`
  severity: low
  Đề xuất: known-limits

- **Hình dạng 1 — đo câu SQL (chỉ dẫn) thay vì đầu ra của từ điển phân khu**
  Người dùng thấy gì: Bí danh dự án đã nghỉ có thể vẫn lọt vào việc nhận biết phân khu mà test không phát hiện, khiến vài tin bị gom hoặc tách sai khu.
  Căn cứ: Ảnh hưởng hẹp, chỉ khi có bí danh đã nghỉ, và phép đo trên dữ liệu thật vẫn bắt phần lớn sai lệch.
  file: `pipeline/scripts/gom-tin-phan-khu.test.mjs`
  severity: low
  Đề xuất: known-limits

- **Hình dạng 1 — grep mã nguồn mau-giu-rieng.mjs thay vì đo payload nó sinh**
  Người dùng thấy gì: Test chưa chứng minh được rằng mẫu gửi cho model bên ngoài đã che hết tên nguồn thật; một sửa đổi sau này có thể làm lộ mà test vẫn xanh.
  Căn cứ: Hiện chưa gửi model nào, và lệnh quét payload riêng vẫn là chốt chặn; cần chú ý trước khi gửi thật.
  file: `_acceptance/khoa-gom-hai-tang/probes/gt5-quet-ten.test.mjs`
  severity: low
  Đề xuất: known-limits

- **Hình dạng 4 — assert che tên chỉ âm tính, không ghim đầu ra**
  Người dùng thấy gì: Bộ che tên có thể xoá cả câu thay vì chỉ che tên nguồn mà test vẫn xanh, làm mẫu gửi đi mất nội dung.
  Căn cứ: Hậu quả chỉ là mẫu chấm kém chất lượng chứ không lộ dữ liệu, và dễ phát hiện khi xem mẫu.
  file: `_acceptance/khoa-gom-hai-tang/probes/gt5-quet-ten.test.mjs`
  severity: low
  Đề xuất: known-limits

⚠ Cụm ngoài vùng phủ: 4/9 lỗi rơi vào file không bộ đo nào phủ (_acceptance/khoa-gom-hai-tang/evals.yaml, _acceptance/khoa-gom-hai-tang/probes/dung-thu.sh, _acceptance/khoa-gom-hai-tang/probes/gt5-quet-ten.test.mjs) — dừng và quyết: mở rộng hợp đồng hay rút phạm vi.
