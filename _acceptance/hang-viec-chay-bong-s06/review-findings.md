# Review findings: hang-viec-chay-bong-s06 (round 3)

## Trong hợp đồng

- **Rào bất biến của migration 185 có kẽ hở: trong giao dịch điền đối chiếu, DB vẫn cho thêm bước vào quyết định cũ** — `db/migrations/185_hang_viec.sql:67` · medium · AC: AC-9
  Đầu tệp (dòng 4) và chú thích dòng 63 cam kết quyết định đã ghi thì «không thêm bước» và «Bước chỉ thêm được trong chính giao dịch ghi đợt của nó». work_decision_same_tx() kiểm điều đó bằng `b.xmin <> pg_current_xact_id()::xid`. Nhưng xmin là giao dịch tạo phiên bản dòng hiện tại, không phải giao dịch INSERT đầu tiên. work_decision_fill_once() cho phép một UPDATE điền kết quả, và UPDATE ấy đổi xmin thành giao dịch đang chạy. Vì vậy `BEGIN; UPDATE work_batches SET result='match', compared_at=now() WHERE id=X; INSERT INTO work_items(batch_id,step_no,step) VALUES (X,99,'...'); COMMIT;` lọt qua trên một đợt đã COMMIT từ trước. Đây đúng là khuôn giao dịch của motNhip() trong bong.mjs: soCu UPDATE rồi quyetMoi INSERT. Mã hiện tại chỉ chèn bước cho đợt mới nên dữ liệu chưa sai.  Kẽ hở này đã nêu ở lượt chấm 2. Sổ d-20261225T234522Z-39 hoãn sang migration 187, nhưng HEAD vẫn giữ nguyên câu cam kết sai ở đầu tệp 185, và ap-may-thu.md không nói tới giới hạn này. Hướng sửa: từ chối khi đợt đã có `result IS NOT NULL`, thêm ca thử «điền đối chiếu rồi thêm bước trong cùng giao dịch», và khai giới hạn trong hồ sơ áp nếu vẫn hoãn. Suy từ ngữ nghĩa MVCC và từ mã; tôi không chạy lại trên DB.
- **Trigger work_decision_same_tx vẫn cho thêm bước vào quyết định cũ, nếu làm trong cùng giao dịch điền đối chiếu** — `db/migrations/185_hang_viec.sql:67` · low · AC: AC-9
  Trigger kiểm «đợt vừa được ghi trong giao dịch này» bằng `b.xmin <> pg_current_xact_id()::xid`. Trong Postgres, xmin thuộc phiên bản dòng hiện tại, không thuộc lần INSERT gốc. `work_decision_fill_once` cho UPDATE một lần để điền result, và UPDATE ấy đổi xmin của dòng thành giao dịch đang chạy.  Vì vậy, với đợt X đã COMMIT từ trước, chuỗi sau lọt qua trigger: `BEGIN; UPDATE work_batches SET result='match', compared_at=now() WHERE id=X; INSERT INTO work_items (batch_id, step_no, step) VALUES (X, 99, 'x'); COMMIT;`. Điều này trái với cam kết «không thêm bước» ở đầu tệp và ở chú thích trên hàm.  Một nhịp của bong.mjs có đúng dạng giao dịch này: soCu UPDATE rồi quyetMoi INSERT. Mã hiện tại chỉ chèn bước cho đợt mới nên chưa làm sai dữ liệu. Ca AC-9 (kiemKhoaQuyetDinh) chỉ thử INSERT ở giao dịch riêng nên không thấy lỗ này.  Hồ sơ đã ghi lỗi này và hoãn sang migration 187 (decisions.jsonl, dòng d-20261225T234522Z-39, ghi là đã chứng lại trên cụm dùng một lần). Tôi báo lại vì mã ở HEAD vẫn còn. Tôi không tự chạy lại trên DB.  Hướng sửa: từ chối thêm bước khi đợt đã có `result IS NOT NULL`.
- **Hơn nửa danh sách vùng nằm ở cuối và luôn rỗng thì vungGanDay trả rỗng: mọi lượt chờ 60 phút thay vì 5, vùng rỗng bị ghi là vùng thiếu, báo cáo không đỏ** — `pipeline/hang-viec/dot.mjs:87` · low · AC: AC-1
  `laLuot` đòi `2 * co.size >= dsVung.length`, trong đó co là các vùng có mặt trong ghi chú của snapshot cuối cộng các vùng có snapshot. Vùng rỗng ở cuối danh sách không sinh snapshot, nên cũng không có trong ghi chú của snapshot cuối. Ví dụ năm vùng có tin đứng trước sáu vùng luôn rỗng: co.size là 5, 10 < 11, nên không lượt hằng ngày nào được nhận.  Khi đó `luot` rỗng và hàm trả `new Set()`. quyetDot hiểu là «chưa biết» và coi mọi vùng là thường có dữ liệu (quyet.mjs dòng 27). Kết quả là eligibleAt lùi thành snapshot cuối cộng 60 phút, và missing_regions ghi tên các vùng luôn rỗng. Điều này trái AC-1 («vùng luôn rỗng trong danh sách chỉ làm chờ thêm 5 phút»). Báo cáo tính «muộn» từ chính eligibleAt đã lùi, nên không đỏ.  Máy thu hôm nay chỉ có một trên sáu vùng rỗng nên chưa gặp. Design doc và decisions.jsonl (dòng d-20261226T012907Z-45) đã khai đây là giới hạn và hoãn sửa. Tôi báo lại vì mã ở HEAD vẫn còn, và lỗi chỉ lộ khi có người bật thêm vùng.
- **Hình dạng 5 (tuyên quét lớp «thêm bước», chỉ có điểm-case): ca AC-9 thử INSERT ở giao dịch riêng, bỏ ô «điền đối chiếu rồi thêm bước trong cùng giao dịch» mà DB cho lọt** — `pipeline/scripts/hang-viec-bong.test.mjs:835` · medium · AC: AC-9
  Chú thích của `kiemKhoaQuyetDinh` tuyên «Mọi phép sửa, xoá sau khi quyết định đã ghi đều bị DB từ chối», tên ca là «DB từ chối sửa, xoá, thêm bước». Với phép thêm bước chỉ có một ô: `[CHEN_BUOC, [chay, 3, "them-sau", null]]`, chạy autocommit và trước khi điền đối chiếu. Trigger `work_decision_same_tx` (185_hang_viec.sql) nhận diện «cùng giao dịch» bằng `b.xmin`, mà UPDATE điền kết quả đổi `xmin` sang giao dịch đang chạy. Chuỗi `BEGIN; UPDATE … result='match'; INSERT INTO work_items …; COMMIT` trên đợt cũ vì thế lọt; decisions.jsonl dòng d-…-39 ghi đã chứng lại điều này trên cụm dùng một lần. Đây cũng là dạng giao dịch của một nhịp thật (`soCu` UPDATE rồi `quyetMoi` INSERT). Con số ghim 16 phép không có ô này nên E11 vẫn xanh.

## Ngoài hợp đồng — người quyết ở Gate 2

Các lỗi dưới đây nằm ngoài phạm vi đã duyệt ở Cổng Phạm vi và CHƯA qua bác bỏ đối kháng — người quyết, máy không sửa và không chấm thứ máy không được sửa.

- **Bóng đọc manifest mà không kiểm schemaVersion, và quyết định dựa vào chữ tự do ở coverage.notes không có trong hợp đồng dữ liệu**
  Người dùng thấy gì: Nếu bên thu đổi cách viết ghi chú hay đổi phiên bản dữ liệu, phần chạy thử có thể lặng lẽ bỏ qua các lượt hằng ngày, và những dòng đã ghi thì không sửa lại được.
  Căn cứ: Hiện chưa chạy bước thật nên không hỏng dữ liệu người dùng, nhưng cần ghi lại để xử lý trước khi hàng việc được khởi bước thật.
  file: `pipeline/hang-viec/dot.mjs`
  severity: medium
  Đề xuất: known-limits

- **evals.yaml không khai hang-viec-bong-mau.mjs trong paths của eval nào, nên đổi ma trận ca không làm bằng chứng cũ**
  Người dùng thấy gì: Sau này ai đó bớt ca thử thì hệ nghiệm thu có thể không báo bằng chứng đã cũ, nên kết quả đạt có thể không còn đáng tin.
  Căn cứ: Không ảnh hưởng người dùng hay dữ liệu hôm nay, chỉ làm yếu việc kiểm về sau và bổ sung sau rất rẻ.
  file: `_acceptance/hang-viec-chay-bong-s06/evals.yaml`
  severity: medium
  Đề xuất: known-limits

- **Thẻ cổng và hồ sơ áp gọi việc khác bằng mã trơn, trái luật «Gọi tên việc»**
  Người dùng thấy gì: Người ký đọc thẻ và hồ sơ áp gặp mã việc không kèm tên ngắn, khó biết đang nói việc gì.
  Căn cứ: Chỉ ảnh hưởng việc đọc hiểu, không chạm dữ liệu, và sửa chữ rất rẻ.
  file: `_acceptance/hang-viec-chay-bong-s06/card-plain.json`
  severity: low
  Đề xuất: known-limits

- **Sổ giới hạn ghi năm mục trùng và một mục đã sửa, tất cả vẫn ở trạng thái «song»**
  Người dùng thấy gì: Người xem sổ thấy số giới hạn còn mở nhiều hơn thực tế, gồm cả một mục đã sửa xong.
  Căn cứ: Chỉ làm lệch con số theo dõi nội bộ, không chạm người dùng hay dữ liệu, dọn sau rất rẻ.
  file: `_acceptance/so-gioi-han.tsv`
  severity: low
  Đề xuất: known-limits

- **Thư mục snapshot gốc không tồn tại bị nuốt thành «không có snapshot»: nhịp bóng vẫn thoát 0, không báo lỗi**
  Người dùng thấy gì: Nếu thư mục dữ liệu thu bị dời hay cấu hình sai, phần chạy thử không quyết gì mà cũng không cảnh báo; chỉ khi mở báo cáo mới thấy.
  Căn cứ: Chỉ xảy ra khi cấu hình sai, không mất hay lộ dữ liệu vì phần này chưa chạy bước thật, nhưng có thể làm phí vài ngày theo dõi.
  file: `pipeline/hang-viec/dot.mjs`
  severity: low
  Đề xuất: known-limits

- **Hình dạng 4 (đối chứng dương rỗng): `co.n >= 2` ở ca HVB-AC-7 «nạp có và không có bóng» luôn đúng, không chứng được bóng chạy trong lúc nạp**
  Người dùng thấy gì: Chưa có bằng chứng chắc rằng phần chạy thử đã thật sự chạy cùng lúc với bước nạp khi kiểm rằng nó không ảnh hưởng dữ liệu.
  Căn cứ: Chưa thấy lỗi thật nào với dữ liệu, chỉ là phép kiểm yếu hơn lời hứa.
  file: `pipeline/scripts/hang-viec-bong.test.mjs`
  severity: medium
  Đề xuất: known-limits

- **Hình dạng 4 (assertion âm-tính-một-mình): `early === 0` ở E4 không thể đỏ, kể cả khi bỏ luật «nhịp chỉ thấy snapshot đã xong»**
  Người dùng thấy gì: Một con số dùng làm bằng chứng rằng không quyết định nào ra sớm thực ra lúc nào cũng đạt, nên không chứng được điều đó.
  Căn cứ: Không đổi hành vi người dùng gặp, chỉ làm một phần bằng chứng lịch sử yếu hơn.
  file: `_acceptance/hang-viec-chay-bong-s06/probes/lich-su.mjs`
  severity: medium
  Đề xuất: known-limits

- **Hình dạng 2 (fixture viết tay đúng khuôn bên đọc): dòng thu `✅ … → <id>` và dòng `manifest ok: <id>` trong log mẫu của AC-5, AC-6 không rút từ bộ thu hay bước nạp**
  Người dùng thấy gì: Nếu bên thu hay bước nạp đổi câu chữ nhật ký, bộ thử vẫn đạt trong khi báo cáo thật xếp sai kết quả các lượt.
  Căn cứ: Chỉ xảy ra khi có người đổi câu chữ, không chạm dữ liệu người dùng và có thể phát hiện qua báo cáo.
  file: `pipeline/scripts/hang-viec-bong-mau.mjs`
  severity: medium
  Đề xuất: known-limits

- **Hình dạng 6 (đo cây khác cây đang kiểm): E7 chỉ đo hai sha đóng băng và vẫn báo đạt khi HEAD đã đi tiếp**
  Người dùng thấy gì: Thay đổi thêm sau lần đo, kể cả lỡ ghi tên thật của nguồn, có thể không bị phép kiểm này bắt.
  Căn cứ: Đã quét phần thay đổi mới và không thấy vi phạm, rủi ro chỉ nằm ở các lần sửa về sau.
  file: `_acceptance/hang-viec-chay-bong-s06/probes/diff-vong.mjs`
  severity: medium
  Đề xuất: known-limits

- **Hình dạng 5 (thiếu ma trận viết trước): số assert của AC-5 so với chính mảng đang chạy, bớt ô vẫn xanh**
  Người dùng thấy gì: Sau này bớt một tình huống thử đối chiếu thì bộ thử vẫn báo đạt.
  Căn cứ: Hiện các tình huống vẫn đủ, rủi ro chỉ khi có người sửa bộ thử.
  file: `pipeline/scripts/hang-viec-bong.test.mjs`
  severity: low
  Đề xuất: known-limits

- **Hình dạng 5 (thiếu ô của danh sách đã khai): E6 hứa ca «đặt mốc mới sau ca đỏ rồi đủ 14 lượt ra 0» nhưng lệnh của E6 không chạy ca ấy**
  Người dùng thấy gì: Tình huống đặt mốc đo mới sau một lần không đạt mới được thử ở mức tính toán, chưa thử qua đúng lệnh báo cáo trên cơ sở dữ liệu.
  Căn cứ: Không có dấu hiệu báo cáo sai, chỉ thiếu một lần thử đầu cuối và bổ sung sau rẻ.
  file: `_acceptance/hang-viec-chay-bong-s06/evals.yaml`
  severity: low
  Đề xuất: known-limits

- **Hình dạng 5 (trục khai mà không có ca): ô «DB chết» của Trục D không được thử ở đâu**
  Người dùng thấy gì: Chưa ai thử trường hợp mất kết nối cơ sở dữ liệu, nên chưa chắc phần chạy thử báo lỗi gọn gàng khi đó.
  Căn cứ: Bước nạp chạy trước và không phụ thuộc phần này, nên hậu quả nhẹ và bổ sung ca thử sau rẻ.
  file: `pipeline/scripts/hang-viec-bong.test.mjs`
  severity: low
  Đề xuất: known-limits

⚠ Cụm ngoài vùng phủ: 5/16 lỗi rơi vào file không bộ đo nào phủ (_acceptance/hang-viec-chay-bong-s06/evals.yaml, _acceptance/hang-viec-chay-bong-s06/card-plain.json, _acceptance/so-gioi-han.tsv, pipeline/scripts/hang-viec-bong-mau.mjs) — dừng và quyết: mở rộng hợp đồng hay rút phạm vi.

