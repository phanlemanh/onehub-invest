# Review findings — soat-dong-bo-cloud-xanh-lai, round 1

## Trong hợp đồng

- **Phép soát phạm vi (AC-10/E10) mù với điều kiện nằm khác dòng với pass()/fail() và với bad.push(): vô hiệu hoá khẳng định đã ký vẫn PASS** — `_acceptance/soat-dong-bo-cloud-xanh-lai/probes/pham-vi.mjs:32` · medium · AC: AC-10
  KHANG_DINH chỉ khớp từng DÒNG có assert/pass(/fail(/expectFail(/problems.push(/hằng số. Trong check-cloud-sync.mjs nhiều khẳng định viết điều kiện ở dòng `if (...)` còn `pass(` ở dòng dưới, và phép so của fidelity/overlap đẩy lỗi qua `bad.push(`. Những dòng này không được đếm. Đã tái hiện (chạy --phu với --ten-gia, không chạm DB): thay `if (rc.ok && sameMap(before2, await md5Map(C)) && ddl.length === 0)` bằng `if (true)`, thay `if (left > 0 && killedAfter === 0 && youngAfter === 1)` bằng `if (true)`, thay `if (khongRo(o)) bad.push(` bằng `if (false) bad.push(` (tắt phép so từng dòng, từng ô giữa cloud và máy thu của fidelity và overlap). Kết quả: `PASS phạm vi: 31 tệp đổi, 72 tên ca, 9 chỗ đổi khẳng định trong 9 dòng khai`, exit 0. Chính nhánh này đã lọt qua chỗ mù đó: dòng gốc `if (a.n !== b.n || a.h !== b.h) bad.push(...)` (phép so md5 đã ký của cloud-sync-atomic AC-3) bị gỡ, nhưng bang-truoc-sau.json để `bo: []` cho mục ấy và probe không báo. Vì vậy câu E10 «hằng số ngưỡng và khẳng định không đổi, số chỗ đổi bằng số dòng khai» không được chứng. Cây cấy «hạ một ngưỡng» chỉ đỏ đúng vì chọn một câu if có pass( cùng dòng.
- **E6 đòi «số ghi của DB nguồn trước và sau bằng nhau» nhưng không có mã nào đo số đó** — `_acceptance/soat-dong-bo-cloud-xanh-lai/evals.yaml:71` · medium · AC: AC-6
  AC-6 viết: lệnh của hàng này không ghi gì vào DB dùng chung, «đo bằng số ghi của DB ấy trước và sau»; expected của E6 lặp lại. Lệnh E6 chỉ là `tren-m5.sh bash db/db-thu.sh ... --chay node --test ... so-nhom.itest.mjs`. Tìm n_tup, xact_commit, pg_stat_database, «số ghi» trong so-nhom.itest.mjs, thư mục hồ sơ và check-cloud-sync* chỉ thấy câu chữ ở contract.md và evals.yaml, không có câu đo nào; phần tổng của lượt đã chạy (gop/so-nhom.txt) chỉ có số ca TAP. Lệnh vẫn thoát 0 dù test có ghi vào DB nguồn, nên vế «không ghi DB dùng chung» của AC-6 sẽ xanh mà không được đo.
- **Hình dạng 5 (tuyên quét LỚP nhưng chỉ có điểm-case): pham-vi.mjs hứa bắt mọi khẳng định, ngưỡng bị đổi, nhưng bộ nhận dạng bỏ sót cả một lớp phép so** — `_acceptance/soat-dong-bo-cloud-xanh-lai/probes/pham-vi.mjs:32` · high · AC: AC-10
  E10/AC-10 hứa «hằng số ngưỡng và khẳng định trong bảy tệp thước không đổi, trừ các dòng khai; số chỗ đổi bằng số dòng khai». Phép đo chỉ đếm dòng khớp KHANG_DINH (assert, pass(, fail(, expectFail(, problems.push(, const số, cell(, timeout). Nó không thấy: `bad.push(...)` (toàn bộ phép so của compareToLocal, dùng ở ca fidelity và overlap), `throw new Error(...)`, và điều kiện `if (...) {` khi pass( nằm ở dòng dưới.  Đã chạy thử: phủ một bản check-cloud-sync.mjs đổi dòng 779 `if (x !== y) bad.push(`date ...`)` thành `if (false) bad.push(...)`, tức tắt hẳn phép so ngày đã ký, rồi gọi `pham-vi.mjs --phu <dir> --ten-gia <tên>`. Kết quả: `PASS phạm vi: ... 9 chỗ đổi khẳng định trong 9 dòng khai`, thoát 0.  Ngay trong diff này cũng có các chỗ đổi thật mà thước không thấy: - Dòng gốc `if (a.n !== b.n || a.h !== b.h) bad.push(...)` (cùng số dòng + cùng md5) bị bỏ. - Dòng `throw new Error(`TRIGGER LA ...`)` bị bỏ. - Điều kiện `if (dongSg && !goi.some(...) ...) {` của SG-fp-khong-toi bị đổi.  Trong bang-truoc-sau.json, hai mục ghi `noi: true` (fidelity/overlap và SN-AC-10) có `bo: []`: chính hai chỗ nới đã khai lại không được đối chiếu với dòng mã nào. Năm cây đỏ (CAY, dòng 120) chỉ cấy lỗi khẳng định ở hai điểm mà regex vốn bắt được (`if (...) pass(` và `assert.deepEqual`), không có ô nào cho bad.push, throw hay điều kiện nhiều dòng, nên lỗ này không lộ.
- **Hình dạng 3 (lời hứa là QUAN HỆ trước = sau, phép đo không có phép so ấy): E6 hứa số ghi của DB nguồn không đổi nhưng không gì đo** — `_acceptance/soat-dong-bo-cloud-xanh-lai/evals.yaml:71` · medium · AC: AC-6
  `expected` của E6 ghi «số ghi của DB nguồn trước và sau bằng nhau», và AC-6 ghi rõ «đo bằng số ghi của DB ấy trước và sau». Lệnh của E6 chỉ là `tren-m5.sh` + `db-thu.sh --chay` + `node --test so-nhom.itest.mjs`. Tìm trong so-nhom.itest.mjs và db-thu.sh không thấy chỗ nào đọc bộ đếm ghi (pg_stat, n_tup, xact_commit) của DB nguồn, in ra hay so hai lần đọc.  Vì vậy lệnh thoát 0 với 14 ca xanh kể cả khi có câu ghi lọt vào DB dùng chung. Vế này chỉ tồn tại trong chữ của evals.yaml. Bảng gap-probe lại ghi chỗ hở «DB dùng chung không bị ghi chưa có phép đo» là đã sửa ở AC-6, E6.

## Ngoài hợp đồng — người quyết ở Gate 2

Các lỗi dưới đây nằm ngoài phạm vi đã duyệt ở Cổng Phạm vi và CHƯA qua bác bỏ đối kháng — người quyết, máy không sửa và không chấm thứ máy không được sửa.

- **`paths` của các eval bỏ sót pipeline/lib/check-cloud-sync*, nên sửa thư viện thước không làm eval nào đo nó chạy lại**
  Người dùng thấy gì: Sau này nếu ai nới lỏng phần lõi của bộ soát, phần lớn các ca đo thật sẽ không được chạy lại và kết quả xanh cũ vẫn được coi là còn đúng. Một chỗ nới như vậy có thể lọt mà không ai thấy.
  Căn cứ: Chưa gây hại cho người dùng hay lộ dữ liệu hôm nay, nhưng làm yếu lưới canh dữ liệu riêng tư cho các lần sửa sau; phần sửa là khai báo nên rẻ.
  file: `_acceptance/soat-dong-bo-cloud-xanh-lai/evals.yaml`
  severity: medium
  Đề xuất: known-limits

- **Test của lệnh gộp xoá tệp luot.json thật, làm mất bộ đệm của lượt 12 ca chạy hàng giờ**
  Người dùng thấy gì: Chạy bộ test thường ngay sau một lượt chấm dài sẽ xoá kết quả đã lưu, người chấm phải chạy lại 12 ca mất hàng giờ và có thể vượt trần giờ.
  Căn cứ: Không sai kết quả và không mất dữ liệu người dùng, chạy lại là được, nhưng tốn hàng giờ máy mỗi lần và chỗ sửa nhỏ.
  file: `pipeline/scripts/check-cloud-sync-gop.mjs`
  severity: medium
  Đề xuất: known-limits

- **Lệnh gộp ném lỗi giữa chừng khi `docker run` đọc RAM hỏng, bỏ lại các ca đang chạy thành tiến trình mồ côi**
  Người dùng thấy gì: Nếu máy chấm trục trặc thoáng qua giữa lượt, cả lượt mất kết quả và còn vài ca chạy ngầm không ai canh trên máy đó, người chấm phải tự dọn rồi chạy lại.
  Căn cứ: Không báo xanh giả và không chạm dữ liệu người dùng; gỡ được bằng cách dọn và chạy lại, nhưng tốn hàng giờ.
  file: `pipeline/scripts/check-cloud-sync-gop.mjs`
  severity: medium
  Đề xuất: known-limits

- **Chạy check-cloud-sync-gop.test.mjs xoá tệp luot.json thật, làm --rang ca/atomic mất đầu ra 12 ca đã chạy**
  Người dùng thấy gì: Mỗi lần chạy bộ test thường, kết quả lượt chấm dài đã lưu bị xoá không báo lý do, các phép chấm sau phải chạy lại cả 12 ca mất hơn một giờ.
  Căn cứ: Không sai kết quả và không mất dữ liệu người dùng, chạy lại là được, nhưng phí giờ máy đáng kể trong khi chỗ sửa nhỏ.
  file: `pipeline/scripts/check-cloud-sync-gop.mjs`
  severity: medium
  Đề xuất: known-limits

- **E1 đòi in số dòng đã đẩy của sáu bảng Người, nhưng lệnh gộp không in dòng ấy**
  Người dùng thấy gì: Người đọc kết quả lượt chấm không thấy sáu bảng Người đã đẩy bao nhiêu dòng, muốn biết phải mở tệp nhật ký riêng của từng ca.
  Căn cứ: Chỉ thiếu con số hiển thị, trường hợp không đẩy được dòng nào vẫn báo đỏ, và con số vẫn tra được trong nhật ký.
  file: `pipeline/scripts/check-cloud-sync-gop.mjs`
  severity: low
  Đề xuất: known-limits

- **Hình dạng 3 (assert «có mặt» trong khi lời hứa là QUAN HỆ): số phép ghim chỉ được kiểm > 0, không so với bằng chứng đã ký**
  Người dùng thấy gì: Nếu sau này ai hạ số phép đo tối thiểu của một ca, không có gì báo động, nên ca đó có thể mất bớt phép kiểm mà vẫn xanh.
  Căn cứ: Hôm nay chưa gây hại hay lộ dữ liệu, chỉ là thiếu chốt chống hạ chuẩn về sau và người duyệt vẫn thấy được thay đổi khi xem lại.
  file: `pipeline/scripts/check-cloud-sync-gop.test.mjs`
  severity: medium
  Đề xuất: known-limits

- **Hình dạng 2 (fixture VIẾT TAY đúng khuôn bên đọc): bộ đọc TAP của lệnh gộp chỉ được thử bằng chuỗi TAP tự gõ**
  Người dùng thấy gì: Nếu công cụ chạy test đổi cách ghi kết quả, một phép kiểm bị bỏ qua có thể được đếm là đạt mà không ai hay.
  Căn cứ: Rủi ro chỉ xảy ra khi công cụ nền đổi định dạng, hôm nay chưa thấy sai kết quả và không chạm dữ liệu người dùng.
  file: `pipeline/scripts/check-cloud-sync-gop.test.mjs`
  severity: low
  Đề xuất: known-limits

⚠ Cụm ngoài vùng phủ: 3/11 lỗi rơi vào file không bộ đo nào phủ (_acceptance/soat-dong-bo-cloud-xanh-lai/evals.yaml) — dừng và quyết: mở rộng hợp đồng hay rút phạm vi.
