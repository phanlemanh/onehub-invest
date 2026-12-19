# Review findings: anh-tin-chay-that-qua-api (round 2)

## Trong hợp đồng

- **Chiều đỏ với host thật của AC-6 (lệnh cay-thu) không có eval hay executor; bằng chứng chỉ là chữ trong README**
  file: `_acceptance/anh-tin-chay-that-qua-api/evals.yaml:64`
  severity: medium
  AC: AC-6
  source: conventions
  detail: AC-6 trong contract.md (dòng 66–69) đòi bộ dò có cặp hai chiều: cấy host nguồn THẬT, đọc lúc chạy từ media.media_url của máy thu, thì phải đỏ. Vòng này thêm `buoc-4.mjs cay-thu` để đáp phát hiện S4 vòng 1. Nhưng config.yaml không có khoá executor nào gọi `cay-thu`, và evals.yaml không có eval nào trỏ tới nó. E14 chỉ chạy buoc-4.test.mjs với máy thu giả, và chính expected của E14 ghi «số ghi ở README bước 4, không trong làn». Vì vậy con số 71 host, 574 chỗ cấy, bắt 574, 0 báo nhầm chỉ nằm ở dạng chữ trong README dòng 457–461, không có dòng run-log hay evidence_required. Cách này lệch mẫu sẵn có của chính hồ sơ: các lệnh chỉ chạy được trên Mac mini (E3, E4, E5, E6) đều có executor `config:executors.script.*` và eval `status: not-run`, còn executor của E11 ghi rõ «đọc nguồn sự thật, không README». Nên thêm một executor (ví dụ `pb40_cay_thu`) và một eval cho AC-6 với `status: not-run`, để số thật đi qua run-log như mọi lệnh chạy ở máy thu khác.

- **Hình dạng 5 (tuyên quét lớp, chỉ điểm-case): ca cay-thu không ghim số chỗ cấy N, nên bỏ cả vòng cấy nhãn hay N=0 vẫn xanh**
  file: `_acceptance/anh-tin-chay-that-qua-api/ap-cloud/buoc-4.test.mjs:71`
  severity: medium
  AC: AC-6
  source: measurement
  detail: Dòng 71 chỉ có `assert.match(log.at(-2), /… cấy (\d+) chỗ, bắt \1/)`, tức chỉ đòi «cấy bao nhiêu thì bắt bấy nhiêu». Test không đặt trước số phần tử của ma trận. Với host giả ['anh1.nguongia-cdn.example','www.nguongia.example'], chuoiDo cho 4 chuỗi dò, trong đó có 2 nhãn không chứa dấu chấm. Theo cayThu trong buoc-4.mjs, số chỗ cấy phải là 2×(4 cột + 1 mediaUrl) + 2×(2 cột nhãn + 1 mediaUrl) = 16. Regex vẫn khớp «cấy 0 chỗ, bắt 0» (vòng host rỗng) và «cấy 10 chỗ, bắt 10» (xoá trọn vòng `for (const n of doHost.filter(...))` cấy nhãn vào COT_NHAN và mediaUrl). Hai đột biến đó đều qua ca này. Ca thứ ba (dòng mang nhãn → 1) chỉ phủ bộ dò nhãn của soatDong trên dòng sạch, không phủ vòng cấy. Thế mà E14 trong evals.yaml hứa «cấy N chỗ bắt N» và mô tả cay-thu là cấy từng host vào mỗi cột, từng nhãn vào hai cột chữ. Lời hứa ấy là một ma trận toàn phần, còn assert chỉ kiểm tự-nhất-quán, không ghim số phần tử (mẫu P105).

## Ngoài hợp đồng — người quyết ở Gate 2

Các lỗi dưới đây nằm ngoài phạm vi đã duyệt ở Cổng Phạm vi và CHƯA qua bác bỏ đối kháng — người quyết, máy không sửa và không chấm thứ máy không được sửa.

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
