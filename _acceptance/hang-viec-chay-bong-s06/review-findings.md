# Review findings: hang-viec-chay-bong-s06 (vòng 2)

## Trong hợp đồng

- **Trigger work_items_same_tx có kẽ hở: giao dịch điền kết quả đối chiếu vẫn thêm được bước vào quyết định cũ** — `db/migrations/185_hang_viec.sql:67` · low · AC: AC-9
  Đầu tệp 185 và AC-9 cam kết quyết định đã ghi thì «không sửa, không xoá, không thêm bước», và dòng 64 ghi «Bước chỉ thêm được trong chính giao dịch ghi đợt của nó». Hàm work_decision_same_tx() kiểm điều đó bằng b.xmin <> pg_current_xact_id()::xid. Trong PostgreSQL, xmin là giao dịch tạo ra phiên bản dòng hiện tại, không phải giao dịch INSERT ban đầu. UPDATE điền kết quả được work_decision_fill_once cho phép sẽ tạo phiên bản dòng mới có xmin bằng giao dịch đang chạy.  Vì vậy chuỗi sau không bị chặn trên một đợt đã COMMIT từ trước: BEGIN; UPDATE work_batches SET result='match', compared_at=now() WHERE id=X; INSERT INTO work_items (batch_id, step_no, step) VALUES (X, 99, 'them-sau'); COMMIT;  Đây đúng là khuôn giao dịch của soCu() trong bong.mjs, nơi mỗi nhịp điền kết quả rồi ghi đợt mới trong cùng giao dịch. Mã hiện tại không thêm bước vào đợt cũ nên chưa hỏng dữ liệu, nhưng bất biến mà migration nói DB giữ thì DB chưa giữ. Ca HVB-AC-9 chỉ thử INSERT ở giao dịch riêng, trước khi điền kết quả, nên không thấy kẽ hở. Tôi suy ra từ ngữ nghĩa MVCC và mã trigger, chưa chạy trên DB.  Hướng sửa khi 185 chưa áp: thêm vế từ chối khi đợt đã có result (b.result IS NOT NULL), hoặc lưu txid lúc tạo vào một cột bất biến rồi so với cột ấy. Thêm ca thử «điền đối chiếu rồi thêm bước trong cùng giao dịch».
- **Báo cáo thoát 0 «KẾT LUẬN: khớp» dù có lượt lệnh cũ chạy đủ năm bước chế biến mà bóng không có quyết định nào** — `pipeline/hang-viec/bao-cao.mjs:32` · medium · AC: AC-6
  Đoạn log không thu ra snapshot nào (x.snap rỗng) chỉ được cộng vào khongSnap rồi `continue` (dòng 32-38). Mã không xem đoạn ấy có dòng `manifest ok` (x.ok) hay dòng bước chế biến (x.stepHashes) không. khongSnap cũng không tham gia tính mã thoát.  Ca hỏng: API nguồn trả 5xx hay lỗi mạng ở mọi vùng. Bộ thu coi đó là lỗi mềm, không ghi snapshot nào và vẫn thoát 0 (chỉ 403/429 mới thoát 3). Tệp bọc hằng ngày đi tiếp: mỗi vùng lấy thư mục mới nhất, nạp lại bản cũ, rồi chạy đủ năm bước chế biến. Theo định nghĩa của thiết kế và AC-6, đó là một lượt chạy trọn (đã đóng, nạp đủ, tới bước chế biến). Bóng không thấy đợt nào nên không quyết gì. Lượt này là bỏ sót, nhưng báo cáo không đưa vào luot, chayTron hay boSot.  Đã chạy lại bằng baoCao và doiChieu thật: 14 lượt khớp cộng một đoạn `snap: []`, năm dòng `manifest ok` bản cũ và năm dòng JOB STEP. Kết quả là mã 0, «lượt 14 · chạy trọn 14 · bỏ sót 0 · lượt không ra snapshot 1», «KẾT LUẬN: khớp ở cả 14 lượt chạy trọn». AC-6 nói mã 0 chỉ khi mọi lượt chạy trọn đều khớp, nên đây là xanh sai ở đúng con số dùng để quyết bước sau. Nếu chỉ một vùng nạp lại bản cũ thì báo cáo đỏ (`nap-lai-ban-cu`), còn cả lượt nạp lại bản cũ thì lại xanh.  Bộ thử không bắt được: mẫu «khong-snap» trong hang-viec-bong-mau.mjs dòng 132 luôn có `buoc: []`, và O_BAO dòng 174 ghim mã 0 cho ca ấy.  Hướng sửa: đoạn không có snapshot mà có stepHashes thì tính là lượt chạy trọn không khớp, hoặc ít nhất không cho ra mã 0.
- **Trigger «bước chỉ thêm trong giao dịch ghi đợt» bị vượt sau khi UPDATE ô đối chiếu, vì UPDATE đổi xmin của dòng đợt** — `db/migrations/185_hang_viec.sql:66` · low · AC: AC-9
  work_decision_same_tx cho INSERT vào work_items khi `b.xmin = pg_current_xact_id()::xid`, và coi điều đó là «đợt vừa được ghi trong giao dịch này». Trong Postgres, UPDATE tạo phiên bản dòng mới có xmin bằng giao dịch đang cập nhật. work_decision_fill_once lại cho phép UPDATE một lần để điền kết quả đối chiếu.  Vì vậy, trong cùng giao dịch với lệnh `UPDATE work_batches SET result = …` trên một đợt cũ, `INSERT INTO work_items (batch_id = đợt cũ, …)` lọt qua trigger. Quyết định đã COMMIT từ trước vẫn bị thêm bước, trái với đầu tệp («không sửa, không xoá, không thêm bước») và với bất biến mà AC-9 dựa vào.  Một nhịp của bong.mjs chạy đúng dạng giao dịch này: soCu UPDATE đợt cũ rồi quyetMoi INSERT work_items trong cùng giao dịch. Mã hiện tại chỉ chèn bước cho đợt mới nên chưa gây sai dữ liệu, nhưng rào ở DB không chặn được như đã tuyên bố.  Phần này suy từ ngữ nghĩa MVCC của Postgres và đọc mã, chưa chạy trên DB. Ca thử AC-9 tôi đọc được chỉ mô tả thêm bước sau khi quyết định đã ghi; tôi không thấy ca nào thêm bước trong cùng giao dịch với UPDATE đối chiếu.  Hướng sửa: trong trigger, từ chối thêm khi đợt đã có `result IS NOT NULL`.

## Ngoài hợp đồng — người quyết ở Gate 2

Các lỗi dưới đây nằm ngoài phạm vi đã duyệt ở Cổng Phạm vi và CHƯA qua bác bỏ đối kháng — người quyết, máy không sửa và không chấm thứ máy không được sửa.

- **Trên đường đọc manifest, bóng không kiểm schemaVersion và dựa vào chữ tự do ở coverage.notes, thứ DATA-CONTRACT không khai (luật bất biến 4)**
  Người dùng thấy gì: Nếu bên thu dữ liệu đổi phiên bản hoặc đổi cách viết ghi chú, bản chạy bóng có thể ghi quyết định sai hoặc bỏ qua mọi lượt hằng ngày mà không có cảnh báo từ phía thu. Dòng đã ghi thì không sửa lại được.
  Căn cứ: Chưa làm hỏng dữ liệu người dùng vì bản chạy bóng không chạy bước nào, nhưng cần thỏa thuận với bên thu dữ liệu và nên xong trước khi hàng việc được khởi việc thật.
  file: `pipeline/hang-viec/dot.mjs`
  severity: medium
  Đề xuất: new-contract

- **Lượt hằng ngày bị nguồn chặn (403/429) ngay ở vùng đầu bị ghi «ngoai-lich» thay vì «nap-hong»**
  Người dùng thấy gì: Khi nguồn chặn ngay từ khu vực đầu tiên, báo cáo ghi lượt đó là thu ngoài lịch thay vì lượt hằng ngày bị hỏng. Số lượt hỏng bị thiếu một và không sửa lại được.
  Căn cứ: Chỉ lệch một con số thống kê ở ca hiếm, không đổi kết luận đạt hay không đạt và không mất dữ liệu, nên ghi nhận là đủ.
  file: `pipeline/hang-viec/doi-chieu.mjs`
  severity: low
  Đề xuất: known-limits

- **Hình dạng 4 (assertion âm-tính-một-mình): `early === 0` ở E4 không thể đỏ, kể cả khi bỏ luật «nhịp chỉ thấy snapshot đã xong»**
  Người dùng thấy gì: Phép thử trên dữ liệu lịch sử không phát hiện được nếu sau này bản chạy bóng lỡ nhìn thấy đợt thu chưa xong. Hiện chưa có dấu hiệu nó đang làm vậy.
  Căn cứ: Người dùng không bị ảnh hưởng và không mất dữ liệu; đây là lỗ hổng của phép kiểm, bảy ngày chạy thật vẫn là thước chính.
  file: `_acceptance/hang-viec-chay-bong-s06/probes/lich-su.mjs`
  severity: medium
  Đề xuất: known-limits

- **Hình dạng 2 (fixture viết tay đúng khuôn bên đọc): dòng liệt vùng, dòng thu và dòng nạp trong log mẫu của AC-5, AC-6 không rút từ bộ thu hay bước nạp**
  Người dùng thấy gì: Nếu bộ thu hoặc bước nạp đổi chữ in ra, các phép thử vẫn báo đạt trong khi báo cáo chạy bóng thật sẽ xếp sai lượt.
  Căn cứ: Sai lệch sẽ lộ ngay trên báo cáo khi chạy thật và không làm mất dữ liệu, nên có thể ghi nhận và sửa khi chữ in đổi.
  file: `pipeline/scripts/hang-viec-bong-mau.mjs`
  severity: medium
  Đề xuất: known-limits

- **Hình dạng 6 (đo cây khác cây đang kiểm): E7 đo hai sha đóng băng, lệnh chấm không báo khi HEAD đã đi tiếp**
  Người dùng thấy gì: Phép kiểm không còn soi các thay đổi thêm vào sau mốc đã ghi, nên một tên nguồn lọt vào hồ sơ sau đó sẽ không bị báo.
  Căn cứ: Hiện chưa thấy vi phạm nào, nhưng nếu lọt tên nguồn lên kho công khai thì khó gỡ, nên người ký cần biết giới hạn này.
  file: `_acceptance/hang-viec-chay-bong-s06/probes/diff-vong.mjs`
  severity: medium
  Đề xuất: known-limits

- **Hình dạng 5 (thiếu ma trận viết trước): số assert của AC-5 so với chính mảng đang chạy, bớt ô vẫn xanh**
  Người dùng thấy gì: Nếu sau này ai đó xóa bớt một tình huống thử, bộ thử vẫn báo đạt và không ai được nhắc.
  Căn cứ: Người dùng không gặp gì hôm nay và việc xóa tình huống thử vẫn thấy được khi soát thay đổi.
  file: `pipeline/scripts/hang-viec-bong.test.mjs`
  severity: low
  Đề xuất: wont-fix

- **Hình dạng 5 (thiếu ô của danh sách đã khai): E6 hứa ca «đặt mốc mới sau ca đỏ rồi đủ 14 lượt ra 0» nhưng lệnh của E6 không chạy ca ấy**
  Người dùng thấy gì: Tình huống đặt mốc đo mới sau một lượt lệch chỉ được thử ở mức tính toán, chưa thử qua đúng lệnh báo cáo người dùng sẽ gõ.
  Căn cứ: Phần tính toán đã có phép thử, người dùng chạy lại báo cáo là thấy kết quả, và không có nguy cơ mất dữ liệu.
  file: `_acceptance/hang-viec-chay-bong-s06/evals.yaml`
  severity: low
  Đề xuất: known-limits

- **Hình dạng 5 (trục khai mà không có ca): ô «DB chết» của Trục D không được thử ở đâu**
  Người dùng thấy gì: Chưa ai thử bản chạy bóng khi cơ sở dữ liệu tắt, gồm cả việc thông báo lỗi có giấu thông tin đăng nhập hay không.
  Căn cứ: Ca này chỉ ảnh hưởng máy vận hành và chạy lại được khi cơ sở dữ liệu sống, nhưng phần giấu thông tin đăng nhập chưa có bằng chứng.
  file: `pipeline/scripts/hang-viec-bong.test.mjs`
  severity: low
  Đề xuất: known-limits

⚠ Cụm ngoài vùng phủ: 2/11 lỗi rơi vào file không bộ đo nào phủ (pipeline/scripts/hang-viec-bong-mau.mjs, _acceptance/hang-viec-chay-bong-s06/evals.yaml) — dừng và quyết: mở rộng hợp đồng hay rút phạm vi.

- **evals.yaml khai `paths` thiếu tệp quyết định kết quả, nên làn ghim lại có thể bỏ qua eval đáng lẽ phải chạy**
  Người dùng thấy gì: Về sau, nếu ai sửa một phần liên quan, một số phép kiểm có thể không được chạy lại, và bằng chứng cũ vẫn hiện xanh dù không còn đúng.
  Căn cứ: Hiện chưa có gì chạy sai và không lộ hay mất dữ liệu; rủi ro chỉ đến ở lần sửa sau, nên ghi lại là đủ.
  file: `_acceptance/hang-viec-chay-bong-s06/evals.yaml`
  severity: medium
  Đề xuất: known-limits

- **Thẻ cổng và hồ sơ áp gọi hàng khác bằng mã trơn, trái luật «Gọi tên việc»**
  Người dùng thấy gì: Người ký đọc thẻ thấy việc khác chỉ được gọi bằng mã, không biết đó là việc gì khi quyết định.
  Căn cứ: Chỉ ảnh hưởng độ dễ đọc của thẻ và hồ sơ, không đụng dữ liệu hay cách hệ thống chạy, sửa sau rất rẻ.
  file: `_acceptance/hang-viec-chay-bong-s06/card-plain.json`
  severity: low
  Đề xuất: known-limits

