# Review findings: anh-tin-chay-that-qua-api (round 2)

## Trong hợp đồng

Hai mục AC-6 của vòng 2 (lệnh cay-thu không có eval; test cay-thu không ghim số chỗ cấy) chuyển xuống «Ngoài hợp đồng» theo phán của
giám sát 19/12: hạn mức tuần 95%, không chạy vòng 3, không đổi evals.yaml hay test (đổi là làm cũ bằng chứng); máy khuyên ghi Known
limits, người quyết ở Cổng 2. Nguyên văn phát hiện của hội đồng giữ trong `evidence-report.md`.

## Ngoài hợp đồng — người quyết ở Gate 2

Các lỗi dưới đây nằm ngoài phạm vi đã duyệt ở Cổng Phạm vi và CHƯA qua bác bỏ đối kháng — người quyết, máy không sửa và không chấm thứ máy không được sửa.

- **AC-6: chiều đỏ với host thật (lệnh cay-thu) không có eval hay executor; số chỉ nằm trong chữ README (chuyển từ Trong hợp đồng)**
  Người dùng thấy gì: Không thấy gì khác. Phép cấy tên miền nguồn thật đã chạy một lần trên máy thu (71 tên miền, cấy 574 chỗ, bắt 574, 0 báo nhầm trên 7.823 dòng) nhưng con số chỉ ghi bằng chữ trong hồ sơ áp, không đi qua sổ chạy như các lệnh máy thu khác.
  Căn cứ: Bộ dò đã chứng hai chiều trên dữ liệu giả trong làn (E14) và một lần trên host thật; thiếu là đường ghi sổ, không phải bộ dò. Thêm executor và eval not-run sau này rẻ, nhưng đổi evals.yaml lúc này làm cũ bằng chứng.
  file: `_acceptance/anh-tin-chay-that-qua-api/evals.yaml`
  severity: medium
  Đề xuất: known-limits

- **AC-6: test cay-thu không ghim số chỗ cấy (dữ liệu giả phải ra 16), nên cấy 0 chỗ hay bỏ vòng cấy nhãn vẫn xanh (chuyển từ Trong hợp đồng)**
  Người dùng thấy gì: Không thấy gì khác. Test chỉ đòi «cấy bao nhiêu bắt bấy nhiêu», nên nếu sau này ai đó làm hỏng vòng cấy nhãn thì test không đỏ.
  Căn cứ: Lần chạy thật trên máy thu ra 574 chỗ đúng ma trận đầy đủ; lỗ chỉ ở phép canh hồi quy. Ghim N=16 là một dòng, nhưng sửa test lúc này làm cũ bằng chứng E14.
  file: `_acceptance/anh-tin-chay-that-qua-api/ap-cloud/buoc-4.test.mjs`
  severity: medium
  Đề xuất: known-limits

- **E4 (pb40_kiem_thung) vẫn gọi kiem-sau không kèm --bo-qua-so-tep dù thùng đã có ảnh; ghi chú «chỉ đọc» sai**
  Người dùng thấy gì: Chạy lại lệnh kiểm thùng ảnh sau khi thùng đã có ảnh sẽ báo đỏ giả, và ghi chú nói lệnh chỉ đọc trong khi nó có ghi thử lên kho ảnh. Không ảnh hưởng ảnh hay dữ liệu thật của người dùng.
  Căn cứ: Chỉ gây nhầm cho người vận hành khi chạy lại, không mất hay lộ dữ liệu, và sửa sau rẻ.
  file: `_acceptance/config.yaml`
  severity: low
  Đề xuất: known-limits

- **Hình dạng 4 (âm tính một mình): khẳng định «khoá Gateway không lọt nhật ký» chỉ chạy trên các nhánh rào trả về trước khi khoá được dùng**
  Người dùng thấy gì: Phép kiểm khoá model không lọt vào nhật ký mới chạy trên các đường dừng sớm, chưa chạy trên đường thật có dùng khoá. Nếu khoá lọt ra nhật ký thì phép kiểm này sẽ không phát hiện.
  Căn cứ: Khoá chỉ nằm ở máy thu và đổi được nếu lộ, nên hậu quả vừa phải, còn sửa phép kiểm sau này rẻ.
  file: `_acceptance/anh-tin-chay-that-qua-api/ap-cloud/buoc-3.test.mjs`
  severity: low
  Đề xuất: known-limits

- **Ảnh bằng chứng E12 trên kho công khai để lộ SĐT người bán, chưa che (r1 · tệp đã đổi)**
  Người dùng thấy gì: Một ảnh bằng chứng đã đăng lên kho công khai có số điện thoại của một người bán, đọc được rõ. Số này vốn là thông tin công khai của người rao bán nên không phải sự cố lộ dữ liệu nhạy cảm.
  Căn cứ: Hậu quả nhẹ vì SĐT người bán đã được xếp là thông tin công khai và ảnh chỉ là tệp bằng chứng, nhưng lệ che ảnh chứng vẫn bị lệch. Che lại hoặc đổi ảnh sau này rẻ.
  file: `_acceptance/anh-tin-chay-that-qua-api/evidence/mau-anh-cong-khai.png`
  severity: low
  Đề xuất: known-limits

- **Executor pb40_do_api còn trong config.yaml nhưng không eval nào gọi (executor chết) (r1 · tệp đã đổi)**
  Người dùng thấy gì: Trong cấu hình nghiệm thu còn một lệnh đo cũ không ai gọi nữa và chú thích của nó ghi nhầm. Người dùng cuối không thấy gì khác đi.
  Căn cứ: Không ảnh hưởng người dùng và không làm mất hay lộ dữ liệu; chỉ gây hiểu nhầm nhẹ cho người đọc cấu hình, dọn lúc nào cũng được.
  file: `_acceptance/config.yaml`
  severity: low
  Đề xuất: wont-fix

- **buoc-2 kiem-sau: cờ --bo-qua-so-tep chỉ được áp cho ca đầu, ca cuối «thùng rỗng lại» vẫn đòi đúng 0 tệp (r1 · tệp đã đổi)**
  Người dùng thấy gì: Lệnh kiểm lại thùng ảnh sau khi đã đẩy hàng nghìn ảnh vào sẽ luôn báo đỏ dù thùng vẫn đúng. Người vận hành không dùng được lệnh này để kiểm lại, và có thể hiểu nhầm là thùng hỏng.
  Căn cứ: Không mất hay lộ dữ liệu, chỉ khiến một lệnh kiểm lại báo đỏ giả, người vận hành tự nhận ra và kiểm bằng cách khác được; sửa sau rẻ.
  file: `_acceptance/anh-tin-chay-that-qua-api/ap-cloud/buoc-2.mjs`
  severity: medium
  Đề xuất: known-limits

- **Hình dạng 4 — assertion «khoá không lọt log» chỉ có chiều âm và gần như luôn đúng (r1 · tệp đã đổi)**
  Người dùng thấy gì: Phép thử xác nhận khoá ghi ảnh không bị in ra nhật ký quá yếu, nên có thể không bắt được trường hợp khoá bị in ra. Nếu khoá lọt vào nhật ký, nhóm có thể không biết.
  Căn cứ: Hậu quả có thể là lộ khoá ghi nếu sau này mã đổi, nhưng hiện chưa có dấu hiệu lọt và khoá chỉ ở máy thu; sửa phép thử sau rẻ và không mất dữ liệu.
  file: `_acceptance/anh-tin-chay-that-qua-api/ap-cloud/buoc-3.test.mjs`
  severity: low
  Đề xuất: known-limits

⚠ Cụm ngoài vùng phủ: 2/4 lỗi rơi vào file không bộ đo nào phủ (_acceptance/anh-tin-chay-that-qua-api/evals.yaml, _acceptance/config.yaml) — dừng và quyết: mở rộng hợp đồng hay rút phạm vi.
