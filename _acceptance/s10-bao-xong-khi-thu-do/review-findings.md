# Review findings: s10-bao-xong-khi-thu-do — round 1

## Trong hợp đồng

Không có finding nào.

## Ngoài hợp đồng — người quyết ở Gate 2

Các lỗi dưới đây nằm ngoài phạm vi đã duyệt ở Cổng Phạm vi và CHƯA qua bác bỏ đối kháng — người quyết, máy không sửa và không chấm thứ máy không được sửa.

- **E2 và E3 thiếu scheduler.ts trong paths; E3 còn thiếu job-step.sh và kiem-ban-kho.mjs, nên bằng chứng không bị tính là cũ khi các tệp này đổi**
  Người dùng thấy gì: Sau này nếu có người sửa phần lịch chạy, hệ thống có thể vẫn coi kết quả kiểm cũ là còn đúng. Lượt thu dở khi đó có thể bị xử lý sai mà không ai được nhắc kiểm lại.
  Căn cứ: Người dùng hôm nay không bị ảnh hưởng và không mất dữ liệu; rủi ro chỉ xuất hiện khi có thay đổi về sau, và bổ sung sau khá rẻ.
  file: `_acceptance/s10-bao-xong-khi-thu-do/evals.yaml`
  severity: medium
  Đề xuất: known-limits

- **E1 hứa chiều đỏ «bản phá cho lệch một dự án» nhưng lệnh của E1 không chạy bản phá nào**
  Người dùng thấy gì: Hồ sơ nói đã chứng minh phép kiểm sẽ báo đỏ khi bỏ sót một dự án, nhưng phần chứng minh đó chưa được chạy. Người đọc hồ sơ có thể tin mức bảo đảm cao hơn thực tế.
  Căn cứ: Không làm mất hay lộ dữ liệu; chỉ là bằng chứng yếu hơn lời ghi, và người ký cần biết điều đó khi chấp nhận.
  file: `_acceptance/s10-bao-xong-khi-thu-do/evals.yaml`
  severity: low
  Đề xuất: known-limits

- **pham-vi.sh so script trình duyệt ở HEAD với bản trước vòng cả sau khi vòng đã vào main**
  Người dùng thấy gì: Sau khi gộp, một thay đổi hợp lệ về cách thu của nguồn này có thể bị phép kiểm cũ báo hỏng, và người làm phải sửa lại hồ sơ đã ký.
  Căn cứ: Người dùng cuối không gặp gì và dữ liệu không bị ảnh hưởng; chỉ tốn thêm công cho lần sửa sau.
  file: `_acceptance/s10-bao-xong-khi-thu-do/probes/pham-vi.sh`
  severity: low
  Đề xuất: known-limits

- **Chú thích đầu tệp về tiền tố lỗi và mã thoát chưa ghi DO-DANG**
  Người dùng thấy gì: Người dùng không thấy gì khác. Người bảo trì đọc ghi chú trong mã sẽ không biết có thêm trường hợp «dừng giữa chừng».
  Căn cứ: Chỉ là ghi chú nội bộ còn thiếu, không đổi kết quả thu và bổ sung sau rất rẻ.
  file: `collector/src/collectors/s10-bang-hang.ts`
  severity: low
  Đề xuất: known-limits

- **pham-vi.sh nuốt lỗi git: vắng ref origin/main thì hai rào «commit mã sau CUOI» tự thành đạt**
  Người dùng thấy gì: Trên một bản chép mã thiếu thông tin nhánh chính, phép kiểm phạm vi có thể báo đạt dù đã có thay đổi ngoài phạm vi. Người duyệt khi đó có thể tin nhầm.
  Căn cứ: Chỉ xảy ra trong môi trường chấm không đầy đủ, không đụng tới dữ liệu người dùng, và trên bản làm việc hiện tại kết quả vẫn đúng.
  file: `_acceptance/s10-bao-xong-khi-thu-do/probes/pham-vi.sh`
  severity: low
  Đề xuất: known-limits

- **Hình dạng 4 (assertion âm tính một mình, không ghim thông điệp): ca «thoát 0 không có tệp kết quả»**
  Người dùng thấy gì: Một trong các phép kiểm cho trường hợp không có kết quả có thể vẫn xanh dù lỗi báo ra là lỗi khác. Một phép kiểm khác vẫn đối chiếu lý do với bản cũ.
  Căn cứ: Không ảnh hưởng trực tiếp người dùng hay dữ liệu, đã có phép kiểm khác che phần này, và siết sau khá rẻ.
  file: `collector/src/test/s10-bang-hang.test.ts`
  severity: medium
  Đề xuất: known-limits

- **Hình dạng 2 (fixture viết tay đúng khuôn bên đọc): hai ca «bảng dòng 1» và «bảng dòng 5» gõ tay JSONL**
  Người dùng thấy gì: Hai trường hợp kiểm dùng dữ liệu dựng bằng tay, không phải kết quả thật của trình duyệt. Nếu định dạng kết quả đổi, hai phép kiểm này có thể không phát hiện.
  Căn cứ: Hai trạng thái này chưa từng thấy trên lượt thu thật, không làm mất dữ liệu hôm nay, và thay bằng dữ liệu thật sau cũng không tốn nhiều.
  file: `collector/src/test/s10-bang-hang.test.ts`
  severity: low
  Đề xuất: known-limits

## Chi tiết kỹ thuật (dòng, nguồn, mô tả)

### 1. paths của E2 và E3
- Vị trí: `_acceptance/s10-bao-xong-khi-thu-do/evals.yaml:24` · severity medium · source: conventions
- probes/lich.mjs chạy cli.js thật, tới `collector/src/core/scheduler.ts`. Nhánh catch của tệp này (dòng 92-104) mới là chỗ ghi phần đã thu của lượt dở vào bản thu rồi ném lại lỗi. Đó đúng là vế «phần đã thu vẫn nằm trong bản thu» của AC-1, và là các trường soBan, bang, failed mà E2 và E3 khẳng định. Tệp này không có trong paths của E2 (dòng 17) lẫn E3 (dòng 24). E3 còn chạy tệp bọc lịch gọi `scripts/lib/job-step.sh` và `pipeline/kiem-ban-kho.mjs`: nó so dòng JOB STEP và số lời gọi bộ nạp, nhưng paths của E3 không khai hai tệp ấy, trong khi E2 có khai. Sửa một trong các tệp này có thể làm sai AC-1 hoặc AC-2 mà phép đo tương ứng vẫn được coi là còn hiệu lực. Kho đã có tiền lệ khai `collector/src/core/scheduler.ts` cho phép đo chạy trọn lượt thu: s02-cua-api, s01-luat-tuan-ghim-danh-sach.

### 2. Chiều đỏ của E1
- Vị trí: `_acceptance/s10-bao-xong-khi-thu-do/evals.yaml:10` · severity low · source: conventions
- Phần expected của E1 ghi «Chiều đỏ: bản phá cho lệch một dự án → đỏ đúng ca 119». Lệnh E1 chỉ dựng rồi chạy hai tệp test, và `collector/src/test/s10-bang-hang.test.ts` không dựng hay chạy bản phá nào. probes/lich.mjs cũng không có bản phá này: nó chỉ có bản «hong-la-do» cho AC-2 và bản trước vòng cho AC-1. Bản trước vòng không xét số đã duyệt, nên không phân biệt được mã cho lệch một dự án. Vì vậy E1 đạt không chứng minh được vế chiều đỏ đã khai, khác với E2, E3 và E4 là các phép đo chạy chiều đỏ ngay trong lệnh. Cần thêm bản phá vào lệnh, hoặc bỏ câu đó khỏi expected.

### 3. pham-vi.sh so với HEAD sau khi gộp
- Vị trí: `_acceptance/s10-bao-xong-khi-thu-do/probes/pham-vi.sh:29` · severity low · source: conventions
- Phần kiểm commit sau CUOI (dòng 18-23) được bọc trong điều kiện CUOI chưa nằm trong origin/main, nên tự thôi sau khi gộp. Dòng 29 `giong "$TRUOC" "$NAY" || exit 1` lấy NAY từ HEAD và nằm ngoài điều kiện ấy. Sau khi gộp, bất kỳ hàng nào sửa hợp lệ `sinhScriptTrong` (nhịp nghỉ, tham số, khuôn bản ghi) sẽ làm E4 đỏ với «ZC39-AC-3 script trình duyệt đổi», dù AC-3 chỉ nói về phần mã của vòng này. paths của E4 có s10-bang-hang.ts, nên đúng thay đổi đó cũng làm phép đo cũ và buộc chạy lại; khi ấy phải sửa phép đo của hồ sơ đã ký. Phép so TRUOC với SAU ở dòng 28 đã đủ cho AC-3; phép so với HEAD nên nằm trong cùng điều kiện chưa gộp.

### 4. Chú thích đầu tệp thiếu DO-DANG
- Vị trí: `collector/src/collectors/s10-bang-hang.ts:7` · severity low · source: conventions
- Khối chú thích đầu tệp (dòng 7-10) là chỗ mô tả bảng mã thoát của script trong và tiền tố lỗi: 0 là ok, MAT-PHIEN → 40, CHAN-403/429 → 45, CAPTCHA → 46, «còn lại → LOI». Vòng này thêm tiền tố DO-DANG cho trường hợp script trong thoát 0 (dòng 176-177), và cli.ts ánh xạ nó thành mã 1. Hai câu «0 ok» và «còn lại → LOI» vì vậy không còn đúng. Nên thêm DO-DANG → 1 vào bảng này.

### 5. pham-vi.sh nuốt lỗi git
- Vị trí: `_acceptance/s10-bao-xong-khi-thu-do/probes/pham-vi.sh:19` · severity low · source: bugs
- Dòng 18 chuyển stderr của `git merge-base --is-ancestor $CUOI origin/main` vào /dev/null, nên lỗi «không có ref» (mã 128) bị coi như «CUOI chưa vào main». Dòng 19 và 21 gọi `git log ... ^origin/main` trong `$(...)`, không xét mã thoát (script không đặt `set -e`; dòng 21 còn nối ống qua sort). Git lỗi thì MOI và TAY rỗng, hai phép `[ -z ... ]` đạt, script vẫn in «ZC39-AC-3 đạt» và thoát 0.
- Đã tái hiện trên bản clone tạm ở HEAD 09db1ff36, thêm một commit sửa `scripts/s10-bang-hang-run.sh` (tệp AC-3 cấm đổi): có origin/main thì «ZC39-AC-3 còn commit mã sau CUOI: ...», mã 1 (đúng); xoá refs/remotes/origin/main thì hai dòng «fatal: bad revision '^origin/main'» rồi «ZC39-AC-3 đạt: đúng 2 tệp mã», mã 0 (sai).
- Phần so GOC..CUOI dùng sha ghi cứng nên không bắt được commit sau CUOI. Chỉ xảy ra khi cây chấm không có ref origin/main (clone nông, bản chép, remote tên khác); trên worktree hiện tại ref có đủ và lượt chạy thật ra đạt đúng. Cách sửa: kiểm `git rev-parse -q --verify origin/main^{commit}` ở đầu và thoát 2 khi vắng, hoặc thêm `|| exit 2` sau hai phép gán (pipefail đã bật).

### 6. Ca «thoát 0 không có tệp kết quả» quá lỏng
- Vị trí: `collector/src/test/s10-bang-hang.test.ts:521` · severity medium · source: measurement
- Vị từ của assert.rejects là `!tin.startsWith("DO-DANG") && tin.length > 0`: chỉ nói lỗi KHÔNG phải DO-DANG, còn mọi lỗi có chữ đều đạt. Chú thích và tên ca hứa «lý do đọc tệp» nhưng không assert nào ghim ENOENT hay đường dẫn `s10-bang-hang-*.jsonl`. Lỗi thiếu env S10_BANG_HANG_BASE, lỗi khoá một-bộ-một-lúc, `LOI: bộ thu trong thoát 1` (vd không gọi được lệnh `true`) hay một TypeError đều làm ca này xanh, dù nhánh đọc tệp thiếu chưa từng chạy. Ca tương ứng trong probes/lich.mjs giu-nguyen có so lý do với bản trước vòng, nên lỗ nằm ở E1, không phải ở cả bộ đo.

### 7. Hai ca gõ tay JSONL
- Vị trí: `collector/src/test/s10-bang-hang.test.ts:531` · severity low · source: measurement
- Dòng 531 dùng printf ghi `{"project_tree":0}`; dòng 543-549 dùng heredoc ghi hai dòng stock_table với payload `{"a":1}`, `{"a":2}`. Cả hai gõ đúng khuôn mà docKetQua đọc, không qua sinhScriptTrong. evals.yaml E1 lại hứa «Dòng kết quả do script trình duyệt THẬT chạy trên trang giả sinh ra; ca không dòng báo xong lấy bằng cách ngắt script thật giữa vòng lặp, không gõ tay», mà đây đúng là hai ca không có dòng báo xong. Script thật không sinh ra hai trạng thái này với mã thoát 0: nó luôn ghi project_tree trước vòng lặp nên không thể có stock_table mà thiếu project_tree; danh sách rỗng thì nó đi tiếp và ghi cả `{xong:true,dem:0}`. Vì vậy ca «trang không liệt kê dự án nào» chưa được đo bằng đầu ra thật (EG_SO_DU_AN=0 trên EGO_SCRIPT_CON_GIA có sẵn nhưng không ca nào dùng), và bên ghi đổi khoá hay khuôn dòng thì hai ca này vẫn xanh.

⚠ Cụm ngoài vùng phủ: 2/7 lỗi rơi vào file không bộ đo nào phủ (_acceptance/s10-bao-xong-khi-thu-do/evals.yaml) — dừng và quyết: mở rộng hợp đồng hay rút phạm vi.
