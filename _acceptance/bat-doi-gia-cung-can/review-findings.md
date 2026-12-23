# Review findings: bat-doi-gia-cung-can (round 1)

## Trong hợp đồng

- **Chiều đỏ mà AC-2, AC-5, AC-7 và E2, E5, E7 cam kết chưa có trong test** — `_acceptance/bat-doi-gia-cung-can/evals.yaml:29` · medium · AC: AC-2
  Ba eval chỉ chạy `node --test` trên một tệp test, nhưng `expected` khai có bản đột biến phải đỏ: - E2: «bỏ trần trong bản sao thì hai ca đầu đỏ». - E5: «bỏ bước loại trong bản sao thì ô lệch đỏ». - E7: «bỏ từng điều kiện trong bản sao thì đỏ đúng ca của nó».  Hợp đồng AC-2, AC-5, AC-7 cũng đòi như vậy. Thực tế `lich-su-gia.test.mjs`, `gom-tin-doi-gia.test.mjs` và `cong-tac-gom-tin.test.mjs` không có ca đột biến nào: không gọi `banSaoMoDun`, không có `assert.throws`. `TRAN_GIA_M2`, `tinGiaM2Lech` và `SAI_SO_GIA_M2` cũng không được probe nào cấy đột biến. Trong ba tệp test thuần của vòng này, chỉ `gom-bai-anh.test.mjs` (E12) làm đúng khuôn có sẵn `pipeline/tests/fixtures/ban-sao-mo-dun.mjs`. E15 còn ghi «Chiều đỏ của bước loại đo ở E5», nên chiều đỏ của AC-5 không được đo ở đâu cả.  Ba eval này sẽ báo xanh với exit 0 dù phần chiều đỏ chưa từng chạy. Điều đó trái ràng buộc của chính kế hoạch: «Mọi phép đo mới có cặp hai chiều».
- **AC-5 thiếu ca «cụm không bài nào ghi giá đồng thì không loại tin nào»** — `pipeline/scripts/gom-tin-doi-gia.test.mjs:140` · low · AC: AC-5
  AC-5 đòi «Một assert mỗi ô» và E5 liệt kê rõ ô «cụm không có giá đồng không loại tin nào». Bảng `O_M2` và ca «cả tin không có diện tích» đi sau nó đều có ít nhất một bài ghi giá đồng (3,2 tỷ), nên nhánh `!coGia.length ? []` trong `tinGiaM2Lech` không được ca nào chạm tới.  Chạy tay với hai bài chỉ ghi giá/m² (40 và 46 triệu/m²) thì mã hiện tại gộp đúng thành một tin, nên đây là lỗ của phép đo, không phải lỗi hành vi. Nếu ai bỏ phần chặn này, `coGia[0]` là undefined và lượt nạp sẽ ném lỗi, trong khi E5 vẫn xanh.
- **Hình dạng 5 (tuyên quét lớp, thiếu ô): E7/E8 không đo danh sách ba hồ sơ phải ký của AC-7** — `pipeline/scripts/cong-tac-gom-tin.test.mjs:9` · high · AC: AC-7
  AC-7 đòi cả ba hồ sơ GT17, PL20 (ghep-tin-vao-danh-muc), GT8 (ro-quang-cao-ngoai-so-tin) đã ký mới bật được; E7 tuyên «mỗi điều kiện một ô». Dòng 9 lấy tên hồ sơ từ chính hằng của mã đang chấm (`const [GT17, PL20, GT8] = HO_SO_CAN_KY`). Các ô ở dòng 14 và 21–23 chỉ so mã chung `ho-so-chua-ky`, không so slug. E8 (lenh-bat.sh dòng 15) chỉ dựng ca GT17 `approved`, không có ca PL20 hay GT8 chưa ký. Đã thử trên bản sao: rút HO_SO_CAN_KY còn mỗi "bat-doi-gia-cung-can" thì tệp test vẫn 30/30 xanh. Bỏ hẳn hai trong ba điều kiện an toàn mà không phép đo nào đỏ.
- **Hình dạng 2 (đầu vào viết tay đúng khuôn bên đọc): điều kiện «checkout chính, đã ở origin/main, pipeline/ không sửa dở» không được đo** — `pipeline/scripts/cong-tac-gom-tin.test.mjs:81` · high · AC: AC-7
  evals.yaml E8 ghi «Điều kiện checkout chính đo ở E7». Nhưng E7 (dòng 16, 17, 81–85) chỉ truyền tay giá trị `cayChinh: true/false` vào thieuDeBat/doiCongTac. Phần tính ra giá trị ấy nằm ở pipeline/cong-tac-gom-tin.mjs (git-dir so git-common-dir, `merge-base --is-ancestor HEAD origin/main`, `git status --porcelain -- pipeline`) và không ca nào chạy tới: các ca gọi lệnh thật đều thoát 2 vì sai cờ trước đó, còn DB thử không tên `oneinvest` nên doiCongTac luôn coi là đạt. Đã thử trên bản sao: thay cả biểu thức bằng `const cayChinh = true` thì vẫn 30/30 xanh. Cả ba vế con của điều kiện này trong AC-7 không có phép đo.
- **Hình dạng 5 (tuyên quét lớp, thiếu ô): E5 thiếu ô «cụm không có giá đồng không loại tin nào»** — `pipeline/scripts/gom-tin-doi-gia.test.mjs:140` · high · AC: AC-5
  E5 và AC-5 tuyên «mỗi ô một assert», trong đó có ô «cụm không bài nào ghi giá đồng thì không loại tin nào». Bảng O_M2 (dòng 140–146) và ca dòng 148 đều có ít nhất một bài ghi giá đồng (3,2 tỷ hoặc 3,0 tỷ), nên nhánh `!coGia.length ? []` của tinGiaM2Lech không được chạy. Đã thử trên bản sao: đổi nhánh ấy thành loại hết mọi tin của cụm thì vẫn 44/44 xanh.
- **Hình dạng 4 (không có đối chứng đỏ): chiều đỏ bằng bản đột biến khai ở E2, E5, E7 không tồn tại trong lệnh đo** — `_acceptance/bat-doi-gia-cung-can/evals.yaml:27` · medium · AC: AC-2
  E2 ghi «Chiều đỏ: bỏ trần trong bản sao thì hai ca đầu đỏ». E5 ghi «bỏ bước loại trong bản sao thì ô lệch đỏ, ghim tên ô». E7 ghi «bỏ từng điều kiện trong bản sao thì đỏ đúng ca của nó». Lệnh của ba eval chỉ là `node --test` trên lich-su-gia.test.mjs, gom-tin-doi-gia.test.mjs, cong-tac-gom-tin.test.mjs. Cả ba tệp không dựng bản sao đột biến nào (không dùng banSaoMoDun, không assert.throws); trong các test của GT17 chỉ gom-bai-anh.test.mjs (E12) làm việc này. E15 còn dẫn lại «Chiều đỏ của bước loại đo ở E5». Exit 0 của ba lệnh vì vậy không chứng minh vế chiều đỏ mà evals và hợp đồng tuyên.
- **Hình dạng 2 (bên đo tự viết lại khuôn): ca «lượt nạp đang chạy» của E8 dùng khoá do probe tự giữ, không phải khoá của lượt nạp thật** — `_acceptance/bat-doi-gia-cung-can/probes/viec.mjs:19` · medium · AC: AC-7
  viec.mjs chép tay `KHOA = "hashtext('gom-tin:cong-tac')"` rồi tự gọi pg_advisory_xact_lock_shared ở lệnh giu-khoa (dòng 56–59). lenh-bat.sh dòng 18 dùng nó làm «lượt nạp đang chạy». Bên ghi thật là `giuKhoaNap(client)` trong main() của pipeline/transform-zalo.mjs dòng 1467; không test hay probe nào của GT17 gọi hoặc kiểm nó (itest gọi runTransformZalo, bỏ qua main). Nếu transform thôi gọi giuKhoaNap hoặc đổi khoá, E7 và E8 vẫn xanh trong khi lệnh bật chen được vào giữa lượt nạp thật. AC-7 đòi «giữ một lượt nạp mở thì lệnh bật thoát 3».

## Ngoài hợp đồng — người quyết ở Gate 2

Các lỗi dưới đây nằm ngoài phạm vi đã duyệt ở Cổng Phạm vi và CHƯA qua bác bỏ đối kháng — người quyết, máy không sửa và không chấm thứ máy không được sửa.

- **Viết lại dungGiaTin làm hỏng phép đo đã ký của GT6 (E4 và E6, lich-su-gia.sh thoát 1)**
  Người dùng thấy gì: Một phép kiểm đã ký của tính năng đổi giá trước đó không còn chạy được, nên lần đo lại bắt buộc trước khi ký sẽ đỏ. Người dùng cổng chưa thấy gì khác, nhưng việc bật tính năng bị kẹt cho tới khi phép kiểm ấy được xử lý.
  Căn cứ: Không lộ hay mất dữ liệu nhưng chặn bước đo lại mà hợp đồng đã hẹn trước khi ký, và đổi một phép đo đã ký cần người duyệt nên không thể chỉ ghi là hạn chế rồi bỏ qua.
  file: `pipeline/lib/lich-su-gia.mjs`
  severity: high
  Đề xuất: new-contract

- **gomDoiGia: tin chỉ ghi giá/m² bị loại khỏi cụm SAU khi đã lấp trường của cụm, nên hai tin cùng căn chỉ khác giá không được gộp**
  Người dùng thấy gì: Khi có một bài chỉ ghi giá trên mét vuông lệch giá chen vào, hai bài khác của cùng căn có thể không được gộp: người xem thấy hai dòng và không thấy lần đổi giá. Trên dữ liệu đo ngày 23/12 chưa gặp trường hợp nào.
  Căn cứ: Hậu quả là lặp dòng và thiếu một mốc đổi giá, không lộ hay mất dữ liệu gốc, hiện chưa xảy ra trên dữ liệu thật; lưu ý số đếm cặp chỉ khác giá lúc áp có thể khiến phải lùi nếu ca này xuất hiện.
  file: `pipeline/lib/gom-tin-hai-tang.mjs`
  severity: medium
  Đề xuất: known-limits

- **kiem_do trả thành công khi psql lỗi, nên đối chứng xanh «nối hai bước» xanh giả**
  Người dùng thấy gì: Trong buổi diễn tập, một bước đối chứng có thể báo đạt ngay cả khi lệnh kiểm không chạy được. Người đọc kết quả có thể tin là đã kiểm trong khi chưa.
  Căn cứ: Chỉ ảnh hưởng độ tin của một dòng đối chứng nội bộ, không đụng dữ liệu người dùng và nhìn số trống trong kết quả là nhận ra được.
  file: `_acceptance/bat-doi-gia-cung-can/probes/dien-tap.sh`
  severity: low
  Đề xuất: known-limits

- **Hình dạng 5 (chỉ có điểm-ca, không có ca biên): ngưỡng 2% của AC-5 không được ghim**
  Người dùng thấy gì: Nếu sau này ai đó đổi mức lệch 2% thành con số khác, các phép kiểm vẫn báo đạt. Khi ấy tin có thể được gộp hay tách sai mà không ai biết.
  Căn cứ: Hành vi hiện tại đúng, chỉ là con số chưa được giữ chặt; không ảnh hưởng người dùng lúc này và bổ sung sau thì rẻ.
  file: `pipeline/scripts/gom-tin-doi-gia.test.mjs`
  severity: medium
  Đề xuất: known-limits

- **Hình dạng 3 (kiểm «có khác» thay cho quan hệ): E1 chấp nhận mọi giá trị giá/m² ở tin có diện tích đổi**
  Người dùng thấy gì: Phép so trên dữ liệu thật đếm được những tin đổi giá trên mét vuông do có thêm diện tích, nhưng không kiểm con số mới có đúng không. Nếu tính sai ở dữ liệu thật, người xem có thể thấy giá trên mét vuông sai mà phép so vẫn báo đạt.
  Căn cứ: Chỉ vài tin trên bản đo thuộc nhóm này và cách tính đã được kiểm riêng ở ca thử, nên rủi ro thấp và không làm mất dữ liệu gốc.
  file: `_acceptance/bat-doi-gia-cung-can/probes/so-tin.mjs`
  severity: medium
  Đề xuất: known-limits

- **Hình dạng 4 (âm tính một mình): «0 tin quá 1 tỷ/m²» của E1 không có đối chứng dương**
  Người dùng thấy gì: Phép đếm tin có giá trên mét vuông vô lý chưa được chứng là phát hiện được khi có lỗi. Nó có thể báo không có tin nào dù thực tế còn, và người xem thấy giá vô lý.
  Căn cứ: Trần giá đã có ca thử riêng và giá gốc không bị đụng, nên hậu quả nhẹ và bổ sung đối chứng sau thì rẻ.
  file: `_acceptance/bat-doi-gia-cung-can/probes/khung.sh`
  severity: medium
  Đề xuất: known-limits

- **Hình dạng 2 (dữ liệu giả viết tay): cảnh báo công tắc gõ tay chỉ đo trên client giả, không đo ở lượt nạp**
  Người dùng thấy gì: Cảnh báo khi công tắc được bật bằng tay chưa được thử trong một lượt nạp thật. Nếu nó không hiện, người vận hành có thể không biết công tắc đã bị bật ngoài lệnh có kiểm.
  Căn cứ: Chỉ là lời nhắc cho người vận hành, lượt nạp vẫn chạy theo công tắc dù có cảnh báo hay không, không ảnh hưởng dữ liệu.
  file: `pipeline/scripts/cong-tac-gom-tin.test.mjs`
  severity: low
  Đề xuất: known-limits

- **Hình dạng 4 (âm tính một mình): đối chứng xanh của lệnh kiểm trong diễn tập vẫn đạt khi psql lỗi**
  Người dùng thấy gì: Một bước đối chứng trong buổi diễn tập có thể báo đạt dù không đo được gì. Người đọc kết quả có thể yên tâm nhầm.
  Căn cứ: Chỉ ảnh hưởng một dòng đối chứng nội bộ, không đụng dữ liệu người dùng và sửa sau rẻ.
  file: `_acceptance/bat-doi-gia-cung-can/probes/dien-tap.sh`
  severity: low
  Đề xuất: known-limits

⚠ Cụm ngoài vùng phủ: 10/15 lỗi rơi vào file không bộ đo nào phủ (_acceptance/bat-doi-gia-cung-can/evals.yaml, _acceptance/bat-doi-gia-cung-can/probes/dien-tap.sh, pipeline/scripts/cong-tac-gom-tin.test.mjs, _acceptance/bat-doi-gia-cung-can/probes/viec.mjs, _acceptance/bat-doi-gia-cung-can/probes/so-tin.mjs, _acceptance/bat-doi-gia-cung-can/probes/khung.sh) — dừng và quyết: mở rộng hợp đồng hay rút phạm vi.

