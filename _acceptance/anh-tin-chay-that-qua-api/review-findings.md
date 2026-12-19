# Review findings: anh-tin-chay-that-qua-api (round 1)

## Trong hợp đồng

- **Hình dạng 2 — host nguồn trong chiều đỏ của bộ dò được viết tay, không lấy từ media.media_url như AC-6 và AC-8 hứa**
  AC: AC-6
  file: `_acceptance/anh-tin-chay-that-qua-api/ap-cloud/buoc-4.test.mjs:34`
  severity: medium
  source: measurement
  detail: AC-6 trong contract.md và expected của E6 hứa chiều đỏ là «cấy vào bản sao ảnh chụp một ô mang host nguồn THẬT (đọc lúc chạy từ media.media_url máy thu)». AC-8 hứa bộ dò của bước 6 có cặp hai chiều giống vậy. Nhưng mọi chiều đỏ của bộ dò host đều chạy trên chuỗi do test tự đặt: `host: ["nguon-gia.example"]` ở buoc-4.test.mjs các dòng 24, 25, 34, 44 và `const HOST = ["scontent.nguongia-cdn.example", "www.nguongia.example"]` ở buoc-6.test.mjs dòng 10. Không lệnh nào đọc host thật bằng `mayThu()`/`hostMayThu()` rồi cấy vào bản sao `docCloud()`: `kiem-sau` và `do` không có chế độ cấy. Vì vậy bộ dò chưa từng gặp dạng host thật (tên miền con của CDN, nhãn). Riêng `soatDong` của buoc-4 chỉ dò chuỗi host đầy đủ, khác `chuoiDo` của buoc-6 là có dò cả nhãn. Một ô chỉ mang nhãn của host thật sẽ không bị bắt, và test với fixture viết tay không lộ ra chỗ hở này. Lời hứa đọc từ phía ghi rồi đưa cho phía đọc không có phép đo nào chạy thật.
  rationale: AC-6 nói rõ chiều đỏ cấy host nguồn thật đọc lúc chạy từ media.media_url máy thu, nhưng test chỉ dùng host viết tay.

- **Hình dạng 4 (thiếu cặp hai chiều trong lệnh sinh evidence) — E7 khai chiều đỏ ở buoc-6.test.mjs nhưng lệnh của eval không chạy tệp đó**
  AC: AC-8
  file: `_acceptance/anh-tin-chay-that-qua-api/evals.yaml:55`
  severity: medium
  source: measurement
  detail: Expected của E7 ghi «Chiều đỏ (buoc-6.test.mjs): tệp đổi sau lượt đo (băm lệch), lệch kỳ vọng, URL thử 19/20, chưa thu hồi, khoá có L3, ô 0 tin có ảnh → thoát 1 gọi tên lỗi». Lệnh của E7 là `config:executors.script.pb40_kiem_ket_qua_api` = `node …/buoc-6.mjs kiem-ket-qua`, chỉ chạy chiều dương trên luot-6.json đã ghim. Trong _acceptance/config.yaml không executor nào chạy buoc-6.test.mjs; chỉ buoc-1.test.mjs được nối qua pb40_buoc1_thuan. Các tệp buoc-2.test.mjs, buoc-3.test.mjs, buoc-4.test.mjs cũng không được nối, dù expected của E4, E6, E11 dựa vào chiều đỏ của chúng. Evidence của E7 vì vậy chỉ có một chiều: phần chiều đỏ chỉ có trong chữ của expected, không có trong đầu ra mà người chấm thấy.
  rationale: AC-8 đòi bộ dò có cặp hai chiều như AC-6, mà lệnh đo của E7 chỉ chạy chiều dương nên evidence thiếu chiều đỏ.

## Ngoài hợp đồng — người quyết ở Gate 2

Các lỗi dưới đây nằm ngoài phạm vi đã duyệt ở Cổng Phạm vi và CHƯA qua bác bỏ đối kháng — người quyết, máy không sửa và không chấm thứ máy không được sửa.

- **Ảnh bằng chứng E12 trên kho công khai để lộ SĐT người bán, chưa che**
  Người dùng thấy gì: Một ảnh bằng chứng đã đăng lên kho công khai có số điện thoại của một người bán, đọc được rõ. Số này vốn là thông tin công khai của người rao bán nên không phải sự cố lộ dữ liệu nhạy cảm.
  Căn cứ: Hậu quả nhẹ vì SĐT người bán đã được xếp là thông tin công khai và ảnh chỉ là tệp bằng chứng, nhưng lệ che ảnh chứng vẫn bị lệch. Che lại hoặc đổi ảnh sau này rẻ.
  file: `_acceptance/anh-tin-chay-that-qua-api/evidence/mau-anh-cong-khai.png`
  severity: low
  Đề xuất: known-limits

- **Executor pb40_do_api còn trong config.yaml nhưng không eval nào gọi (executor chết)**
  Người dùng thấy gì: Trong cấu hình nghiệm thu còn một lệnh đo cũ không ai gọi nữa và chú thích của nó ghi nhầm. Người dùng cuối không thấy gì khác đi.
  Căn cứ: Không ảnh hưởng người dùng và không làm mất hay lộ dữ liệu; chỉ gây hiểu nhầm nhẹ cho người đọc cấu hình, dọn lúc nào cũng được.
  file: `_acceptance/config.yaml`
  severity: low
  Đề xuất: wont-fix

- **buoc-2 kiem-sau: cờ --bo-qua-so-tep chỉ được áp cho ca đầu, ca cuối «thùng rỗng lại» vẫn đòi đúng 0 tệp**
  Người dùng thấy gì: Lệnh kiểm lại thùng ảnh sau khi đã đẩy hàng nghìn ảnh vào sẽ luôn báo đỏ dù thùng vẫn đúng. Người vận hành không dùng được lệnh này để kiểm lại, và có thể hiểu nhầm là thùng hỏng.
  Căn cứ: Không mất hay lộ dữ liệu, chỉ khiến một lệnh kiểm lại báo đỏ giả, người vận hành tự nhận ra và kiểm bằng cách khác được; sửa sau rẻ.
  file: `_acceptance/anh-tin-chay-that-qua-api/ap-cloud/buoc-2.mjs`
  severity: medium
  Đề xuất: known-limits

- **Hình dạng 4 — assertion «khoá không lọt log» chỉ có chiều âm và gần như luôn đúng**
  Người dùng thấy gì: Phép thử xác nhận khoá ghi ảnh không bị in ra nhật ký quá yếu, nên có thể không bắt được trường hợp khoá bị in ra. Nếu khoá lọt vào nhật ký, nhóm có thể không biết.
  Căn cứ: Hậu quả có thể là lộ khoá ghi nếu sau này mã đổi, nhưng hiện chưa có dấu hiệu lọt và khoá chỉ ở máy thu; sửa phép thử sau rẻ và không mất dữ liệu.
  file: `_acceptance/anh-tin-chay-that-qua-api/ap-cloud/buoc-3.test.mjs`
  severity: low
  Đề xuất: known-limits

⚠ Cụm ngoài vùng phủ: 6/6 lỗi rơi vào file không bộ đo nào phủ (_acceptance/anh-tin-chay-that-qua-api/evidence/mau-anh-cong-khai.png, _acceptance/config.yaml, _acceptance/anh-tin-chay-that-qua-api/ap-cloud/buoc-2.mjs, _acceptance/anh-tin-chay-that-qua-api/ap-cloud/buoc-4.test.mjs, _acceptance/anh-tin-chay-that-qua-api/evals.yaml, _acceptance/anh-tin-chay-that-qua-api/ap-cloud/buoc-3.test.mjs) — dừng và quyết: mở rộng hợp đồng hay rút phạm vi.
