# Review findings: khoa-gom-hai-tang (round 4)

## Trong hợp đồng

- **ham-gom.sh (E2, E3, E4, E6, E8) chắc chắn đỏ: chỗ cấy đột biến đầu tiên không còn khớp mã sau 858d65ea0**
  AC: AC-2
  file: `_acceptance/khoa-gom-hai-tang/probes/ham-gom.sh:27`
  severity: high
  source: conventions
  detail: dot_bien đầu tiên tìm chuỗi cố định 'const k1 = nguoi ? `${nguoi}|${chu}` : `bai:${it.post.post_id}`;'. Commit 858d65ea0 (bài chữ rỗng không chung bản chữ) đã viết lại dòng này ở pipeline/lib/gom-tin-hai-tang.mjs:77 thành 'const k1 = !nguoi ? `bai:${it.post.post_id}` : chu.trim() ? `${nguoi}|${chu}` : `${nguoi}|bai:${it.post.post_id}`;'. Chạy grep -F trên HEAD thì không thấy chuỗi đó, nên ham-gom.sh in «ĐỎ: không tìm thấy chỗ đột biến «gộp khác người cùng chữ» — thước lệch mã», đặt RC=1 và kết thúc ĐỎ. Cả năm eval E2, E3, E4, E6, E8 dùng chung lệnh này. Bằng chứng XANH trong evidence-report.md lấy ở verified_commit eaa6460c7. Commit đó chưa chứa 858d65ea0 (đã kiểm bằng merge-base --is-ancestor), nên ô XANH hiện có không phủ mã ở HEAD, và lượt chấm vòng 4 sẽ đỏ năm eval vì lỗi của thước chứ không phải của vật. Đột biến «gộp khác người cùng chữ» (AC-2 ô 4) cũng mất tác dụng chứng thước. Bảy chỗ cấy còn lại vẫn khớp.
  Lý do vào hợp đồng: phép thử đột biến «khác người cùng chữ» của ô 4 AC-2 mất tác dụng và cả năm eval đỏ vì thước lệch mã.

- **ham-gom.sh: chỗ cấy đột biến đầu tiên không còn khớp mã, E2/E3/E4/E6/E8 sẽ đỏ «thước lệch mã»; vòng 3 chỉ chép kết quả vòng 2**
  AC: AC-2
  file: `_acceptance/khoa-gom-hai-tang/probes/ham-gom.sh:25`
  severity: high
  source: bugs
  detail: Đột biến «gộp khác người cùng chữ» tìm chuỗi neo 'const k1 = nguoi ? `${nguoi}|${chu}` : `bai:${it.post.post_id}`;'. Commit 858d65ea0 (HEAD~4) đã viết lại dòng này trong pipeline/lib/gom-tin-hai-tang.mjs thành 'const k1 = !nguoi ? `bai:${it.post.post_id}` : chu.trim() ? `${nguoi}|${chu}` : `${nguoi}|bai:${it.post.post_id}`;'. Ở HEAD, `git show HEAD:pipeline/lib/gom-tin-hai-tang.mjs | grep -cF <neo>` trả 0. Vì vậy `grep -qF` ở dòng 17 hụt, dot_bien in «ĐỎ: không tìm thấy chỗ đột biến … thước lệch mã» và đặt RC=1, nên ham-gom.sh thoát đỏ với mã hiện tại. Năm eval E2, E3, E4, E6, E8 cùng gọi tệp này nên cùng đỏ. Ô «khác người cùng chữ» (GT5-AC-2 ô 4) cũng mất phép thử đột biến. run-log.jsonl vòng 3 ghi E2/E3/E4/E8 là `carried_from_round: 2` (sha eaa6460), tức là chép kết quả từ trước khi đổi khoá tầng một. Bằng chứng xanh ấy không phản ánh mã đang chấm. Cần cập nhật chuỗi neo theo dòng k1 mới rồi chạy lại các eval này.
  Lý do vào hợp đồng: cùng gốc với mục trên: ô «khác người cùng chữ» của AC-2 mất phép thử đột biến và bằng chứng xanh không phủ mã hiện tại.

- **Hình dạng 2 (fixture viết tay đúng khuôn bên đọc): ô AC-8 dùng nhãn `dangBai` mà không bộ ghi nào sinh ra**
  AC: AC-8
  file: `pipeline/scripts/gom-tin-hai-tang.test.mjs:179`
  severity: high
  source: measurement
  detail: Fixture `bai()` (dòng 15) dựng tay đối tượng đúng khuôn mà `gomHaiTang` đọc (`kind`, `priceVnd`, `bedrooms`, `areaM2`, `unit`, `phones`, `dangBai`, `post`), với pn/dt/giá gán tay tách khỏi chữ. Nó không đi qua parsePost hay bước 2+3 của transform-zalo. Ba ô AC-8 (dòng 179–181) gán `dangBai: "ro_hang"` / `"mot_can"`. Trong khi đó transform-zalo.mjs không gán `pr.dangBai` ở chỗ nào: `grep dangBai` chỉ ra lib/gom-tin-hai-tang.mjs. nhanBaiS03 của GT8 trả `"ro"|"quang-cao"|"tim"`, cũng không trả `ro_hang` hay `mot_can`, và cả repo không nơi nào ghi `mot_can`. Vì vậy ba ô xanh chỉ chứng nhánh `if (it.dangBai != null && ...)` trên một trường mà đường chạy thật không bao giờ có. AC-8 («bài có nhãn dạng bài của GT8 khác mot_can thì không gộp») chưa được đo trên đầu ra thật của bộ ghi. Điều này trái lời evals.yaml dòng 5 («không fixture viết tay đúng khuôn bên đọc») và E2 dòng 26 («bài rút từ bài thật»): mọi bài trong tệp test đều viết tay. Ngoài ra E8 hứa «test gọi khoá với bài có và không có silver_labels ra cùng kết quả», nhưng tệp test không có ca nào nhắc silver_labels.
  Lý do vào hợp đồng: AC-8 đòi bài có nhãn dạng bài của GT8 không gộp, nhưng chưa chứng trên nhãn thật mà bộ ghi sinh ra.

- **Hình dạng 5 (tuyên quét LỚP nhưng chỉ có điểm-case): «ma trận lối B» chỉ có ca đổi một yếu tố, và chỉ một tập trường thiếu**
  AC: AC-4
  file: `pipeline/scripts/gom-tin-hai-tang.test.mjs:152`
  severity: medium
  source: measurement
  detail: evals.yaml E4 (dòng 44) tuyên «Ma trận lối B (Hỏi-6): cùng thiếu đúng các trường × trường có mặt × giá × loại × người × cửa sổ × ngưỡng 0,3», một assert mỗi ô. Phần lối B ở dòng 152–170 lại là khoảng 11 test rời, mỗi test đổi một yếu tố, không có tích chéo viết trước. Chiều «cùng thiếu đúng các trường» chỉ có một giá trị: mọi ca dựng từ `thue()`/`bai(..., dt: null)`, tức chỉ thiếu diện tích; riêng ca dòng 157 thêm pn: null cho một vế. Không ca B nào cho bản chữ cùng thiếu số phòng, phân khu, mã, hay tổ hợp nhiều trường. Vì vậy lớp «mẫu theo tập trường thiếu» (`mau()` ghép `...TRUONG.map(...)`) chỉ được chứng ở một phần tử. Số assert không bằng số ô của ma trận đã tuyên, khác với khối ma trận 48 ô của luật nhập (dòng ~110–127), khối đó viết đủ.
  Lý do vào hợp đồng: AC-4 đòi một assert mỗi ô cho lối B (khác tập trường thiếu, các trường có mặt), test chỉ phủ một phần.

- **Hình dạng 1 (đo chỉ dẫn thay vì đầu ra): test A3 grep mã nguồn mau-giu-rieng.mjs thay vì đo payload nó sinh ra**
  AC: AC-9
  file: `_acceptance/khoa-gom-hai-tang/probes/gt5-quet-ten.test.mjs:27`
  severity: medium
  source: measurement
  detail: Test «GT5-A3 mau-giu-rieng.mjs nạp danh sách che qua napTen, không tự đọc source_registry» đọc chữ của tệp nguồn, bỏ comment, rồi `assert.equal(/source_registry/.test(src), false)` và `assert.match(src, /await napTen\(c\)/)`. Lời hứa A.3 là payload gửi model được che bằng danh sách của bộ nạp chung, kể cả định danh source_ids. Test này chỉ đo chuỗi lệnh gọi có mặt trong mã. Nó không chạy bộ dựng mẫu, cũng không quét payload đầu ra để thấy source_ids đã bị che. Mã gọi `napTen` mà dùng sai kết quả, ví dụ che bằng biến khác hay cắt trước khi che, vẫn xanh. Ngược lại, chỉ cần đổi tên biến client (`c`) là đỏ giả. Ca A3 ở dòng 25 đo `maskSourceNames` của lib, không đo đầu ra của mau-giu-rieng.mjs.
  Lý do vào hợp đồng: AC-9 đòi lệnh kiểm quét toàn bộ payload đã gửi và in 0 tên nguồn, test chỉ grep mã nguồn.

- **Hình dạng 3 (assert có mặt/khác nhau trong khi lời hứa là QUAN HỆ): «tắt lại thì quay về khoá cũ» không được assert**
  AC: AC-7
  file: `_acceptance/khoa-gom-hai-tang/probes/duong-noi.sh:28`
  severity: medium
  source: measurement
  detail: Contract AC-7 hứa «Tắt công tắc lại thì tin quay về khoá cũ, cũng không mất đường nối». Dòng 28 chỉ chạy `node $D so-sanh "$RA/s4.json" "$RA/s5.json" khac >/dev/null && echo ...`. Lệnh này so S5 (sau khi tắt lại) với S4 (lượt bật) theo chiều «khác nhau», nuốt đầu ra, và không cộng vào RC: lệch hay không, eval vẫn xanh. Quan hệ thật cần chứng là thành phần S5 bằng đường chuẩn khoá cũ (S1, hoặc một lượt khoá cũ trên cùng bản chép). Quan hệ đó không bao giờ được so. Một bản lỗi mà khi tắt lại vẫn để lại tin gom theo khoá mới, chỉ cần khác S4 ở một tin, vẫn qua. Phần «không mất đường nối» (treo ở dòng 27) có gate, phần «quay về khoá cũ» thì không.
  Lý do vào hợp đồng: AC-7 hứa tắt công tắc lại thì tin quay về khoá cũ, nhưng quan hệ này không được so và không cộng vào mã thoát.

## Ngoài hợp đồng — người quyết ở Gate 2

Các lỗi dưới đây nằm ngoài phạm vi đã duyệt ở Cổng Phạm vi và CHƯA qua bác bỏ đối kháng — người quyết, máy không sửa và không chấm thứ máy không được sửa.

- **Các probe chạy song song cùng ghi đè tệp nguồn trong cây làm việc: có tranh chấp, bản lưu có thể giữ nhầm mã đã cấy đột biến**
  Người dùng thấy gì: Khi nhiều lượt kiểm chạy cùng lúc, kết quả đo có thể sai và mã thử nghiệm có thể sót lại trong thư mục làm việc. Người dùng cuối không bị ảnh hưởng, chỉ người chấm phải chạy lại.
  Căn cứ: Chỉ ảnh hưởng bước nghiệm thu nội bộ, không mất dữ liệu người dùng, chạy lại tuần tự là gỡ được, sửa sau không đắt.
  file: `_acceptance/khoa-gom-hai-tang/probes/cong-tac.sh`
  severity: high
  Đề xuất: known-limits

- **Các probe sửa thẳng mã nguồn dùng chung trong cây làm việc khi các eval chạy song song: bản sao lưu có thể chép phải bản đã đột biến, và đột biến lọt vào lượt đo của eval khác**
  Người dùng thấy gì: Các lượt kiểm chạy song song có thể làm hỏng số đo của nhau và để sót mã thử nghiệm trong thư mục làm việc. Người dùng cuối không thấy gì, chỉ việc nghiệm thu bị nhiễu.
  Căn cứ: Hậu quả giới hạn ở bước chấm nội bộ, không động tới dữ liệu thật, phát hiện được khi kiểm diff và chạy lại.
  file: `_acceptance/khoa-gom-hai-tang/probes/cong-tac.sh`
  severity: high
  Đề xuất: known-limits

- **Gom hai tầng: bài cùng người, cùng chữ mà khác loại tin (bán/thuê) vẫn chung một bản chữ, nên tin ghi ra lấy kind của bài đầu**
  Người dùng thấy gì: Nếu một người đăng cùng một nội dung vào cả nhóm bán và nhóm thuê, hai bài có thể bị gom thành một tin và mang nhầm loại bán hay thuê của bài đầu.
  Căn cứ: Gây sai loại tin trên cổng nhưng hiếm gặp, chỉ khi công tắc bật; dữ liệu gốc còn nguyên nên gom lại được, sửa sau không đắt.
  file: `pipeline/lib/gom-tin-hai-tang.mjs`
  severity: medium
  Đề xuất: new-contract

- **Hình dạng 1 (đo chỉ dẫn thay vì đầu ra): test AC-5 khớp regex trên chuỗi SQL.tuDien thay vì chạy câu**
  Người dùng thấy gì: Một bài kiểm về cách tra tên phân khu chỉ đối chiếu chữ trong câu truy vấn, nên một lỗi nhỏ trong điều kiện có thể lọt. Các kiểm chứng khác trên dữ liệu thật vẫn bắt phần lớn lỗi này.
  Căn cứ: Rủi ro thấp vì đã có phép kiểm trên dữ liệu chép bù lại, không mất dữ liệu, sửa tốn công hơn lợi ích.
  file: `pipeline/scripts/gom-tin-phan-khu.test.mjs`
  severity: low
  Đề xuất: wont-fix

## Chưa adversarial-verify (refuter chết)

⚠ Cụm ngoài vùng phủ: 6/10 lỗi rơi vào file không bộ đo nào phủ (_acceptance/khoa-gom-hai-tang/probes/ham-gom.sh, _acceptance/khoa-gom-hai-tang/probes/cong-tac.sh, _acceptance/khoa-gom-hai-tang/probes/gt5-quet-ten.test.mjs, _acceptance/khoa-gom-hai-tang/probes/duong-noi.sh) — dừng và quyết: mở rộng hợp đồng hay rút phạm vi.
