# Review findings: gia-mot-dem-s01 — vòng 1

## Trong hợp đồng

Không có.

## Ngoài hợp đồng — người quyết ở Gate 2

Các lỗi dưới đây nằm ngoài phạm vi đã duyệt ở Cổng Phạm vi và CHƯA qua bác bỏ đối kháng — người quyết, máy không sửa và không chấm thứ máy không được sửa.

- **Rào DB của itest và script đo dùng danh sách chặn hai tên, trong khi pattern của kho là chỉ cho phép oneinvest_suite_*** 
  Người dùng thấy gì: Nếu người chạy trỏ nhầm bộ kiểm vào một kho dữ liệu khác hai tên bị chặn, bộ kiểm sẽ ghi thật và đổi giá, xoá bảng chỉ số ở đó.
  Căn cứ: Chỉ xảy ra khi trỏ nhầm, nhưng khi xảy ra thì hỏng dữ liệu thật và khó gỡ, trong khi chặn lại rẻ; người ký nên cân nhắc làm sớm.
  file: `pipeline/scripts/s01-gia.itest.mjs`
  severity: medium
  Đề xuất: known-limits

- **Khối lùi và khối kiểm sau trong ap.md dùng biến và hàm chỉ có ở khối khác; thước E7 tự bơm phần thiếu nên không bắt được**
  Người dùng thấy gì: Người vận hành mở cửa sổ mới để lùi hoặc kiểm sau khi áp sẽ gặp lệnh không chạy được, và phải tự tìm lại chỗ để bản sao lưu.
  Căn cứ: Không tự làm hỏng dữ liệu nhưng làm chậm việc lùi đúng lúc số sai đang hiện công khai; sửa hồ sơ thì rẻ.
  file: `_acceptance/gia-mot-dem-s01/ap-may-thu/ap.md`
  severity: medium
  Đề xuất: known-limits

- **Chú thích đầu dat-lai-gia-dem.sql chỉ sai trình tự áp, trái với ap.md**
  Người dùng thấy gì: Người vận hành đọc ghi chú đầu tệp có thể chạy thêm bước mà hồ sơ áp cấm, làm xuất hiện thêm căn ngoài phạm vi.
  Căn cứ: Chỉ là một dòng ghi chú sai, sửa rất rẻ, nhưng làm theo thì ảnh hưởng dữ liệu tự lên cổng công khai.
  file: `_acceptance/gia-mot-dem-s01/ap-may-thu/dat-lai-gia-dem.sql`
  severity: low
  Đề xuất: known-limits

- **Lệnh áp nuốt lỗi của 300/400/410: vòng for trong ap.md không dừng và thoát 0, kiểm sau cũng xanh**
  Người dùng thấy gì: Nếu một bước tính chỉ số lỗi lúc áp, lệnh vẫn báo như thành công và bảng chỉ số trống hoặc dở có thể tự lên cổng công khai.
  Căn cứ: Hậu quả nặng và người dùng cổng không tự gỡ được, dù chỉ xảy ra khi có lỗi lúc áp; sửa trước lượt áp thì rẻ nên người ký nên cân nhắc.
  file: `_acceptance/gia-mot-dem-s01/ap-may-thu/ap.md`
  severity: medium
  Đề xuất: known-limits

- **Hình dạng 2 (fixture viết tay đúng khuôn bên đọc): ca báo cáo CẢNH BÁO của AC-2 nạp kết quả dựng tay, không đi qua giaMotDem hay transform**
  Người dùng thấy gì: Nếu sau này lượt cập nhật giá ngừng in cảnh báo, bộ kiểm vẫn báo đạt và người vận hành không biết căn nào bị mất giá.
  Căn cứ: Chưa thấy người dùng bị ảnh hưởng hôm nay; đây là thiếu lưới bắt lỗi về sau, bổ sung được khi cần.
  file: `pipeline/scripts/s01-gia.test.mjs`
  severity: medium
  Đề xuất: known-limits

- **Hình dạng 4 (assertion âm tính một mình): AC-4 «transform chỉ lấp đêm trống» chỉ đo vế không ghi đè, không có đêm trống nào để đối chứng**
  Người dùng thấy gì: Đêm chưa có giá có thể không được điền giá, nhất là ở TP.HCM, mà bộ kiểm không phát hiện.
  Căn cứ: Giá căn trên thẻ không bị sai vì việc này; phần ảnh hưởng chỉ là đêm trống và có thể làm rõ sau.
  file: `pipeline/scripts/s01-gia.itest.mjs`
  severity: medium
  Đề xuất: known-limits

- **Hình dạng 4 (không ghim được thông điệp): «LAY DON GIA TRUOC GIAM» là nhánh mặc định của kiemCa, mọi kiểu sai đều nhận nhãn này**
  Người dùng thấy gì: Khi bộ kiểm giá báo đỏ, lý do ghi ra có thể không đúng nguyên nhân; người dùng cổng không thấy gì khác.
  Căn cứ: Chỉ ảnh hưởng người bảo trì lúc dò lỗi, giá sai vẫn bị bắt.
  file: `pipeline/scripts/s01-gia.test.mjs`
  severity: low
  Đề xuất: wont-fix

- **Hình dạng 4 (assertion âm tính một mình): ca pdpBookIt = null so null với null, không phân biệt «lưu nguyên null» với «mất khoá»**
  Người dùng thấy gì: Nếu bộ nạp bỏ mất phần khối đặt phòng đang trống, bộ kiểm không nhận ra; giá hiện ra cho người dùng không đổi.
  Căn cứ: Phần bị bỏ sót vốn không mang giá nên hậu quả gần như không có.
  file: `pipeline/scripts/s01-gia.itest.mjs`
  severity: low
  Đề xuất: wont-fix

- **Hình dạng 1 (đo chỉ dẫn thay vì đầu ra): chiều đỏ của E3 kiểm mảng hằng gõ tay và dữ liệu ca, không chạy bộ nạp hay bộ đọc bị phá**
  Người dùng thấy gì: Bộ kiểm chưa chứng minh được rằng nó sẽ phát hiện khi bản thu mới bị từ chối hoặc giá bị lấy sai chỗ.
  Căn cứ: Hành vi hiện tại vẫn được kiểm trên đường chạy thật; chỉ thiếu bằng chứng cho khả năng bắt lỗi về sau.
  file: `pipeline/scripts/s01-gia.itest.mjs`
  severity: low
  Đề xuất: known-limits

## Chi tiết kỹ thuật của các mục ngoài hợp đồng

### Ngoài-1 — Rào DB dùng danh sách chặn
file:line: `pipeline/scripts/s01-gia.itest.mjs:33` · severity: medium · source: conventions

`if (db === "oneinvest" || db === "oneinvest_may_thu") throw` chỉ chặn đúng hai tên. Các itest có ghi dữ liệu khác của kho (anh-cong-khai, huong-view-noi-that, s08-du-an, nhanh-ro-quang-cao, s03-loc-gia-thue-sai...) đều bắt buộc DATABASE_URL khớp `/\/oneinvest_suite_[a-z0-9_]+$/`. Bộ này nguy hiểm hơn chúng vì COMMIT thật, không bọc ROLLBACK: chạy bộ nạp và transform như tiến trình riêng, UPDATE giá đêm của mọi căn `abnb_`, chạy 300_metrics.sql (mở đầu bằng TRUNCATE market_metrics). `db/db-thu.sh --chay` không bù được: khi DATABASE_URL đã trỏ DB khác `oneinvest` hoặc máy chủ khác thì nó giữ nguyên URL và `exec` lệnh. Vì vậy một URL trỏ DB tên khác (vd `postgres` trên cloud, hay một DB `oneinvest_<việc>` của dãy khác) lọt rào và bị ghi. Cùng lỗi ở `_acceptance/gia-mot-dem-s01/ap-may-thu/do-tren-ban-chep.sh` dòng 16 (`case $DB in oneinvest|oneinvest_may_thu|"")`). Nên đổi cả hai sang danh sách cho phép `oneinvest_suite_*`.

### Ngoài-2 — Khối lùi và kiểm sau không tự chạy được
file:line: `_acceptance/gia-mot-dem-s01/ap-may-thu/ap.md:61` · severity: medium · source: conventions

Mục 4 (lùi) dùng `$B` (khai ở mục 3), hàm `P` (khai ở mục 1) và đường tương đối `sql/$f.sql` (cần cwd pipeline/ của mục 1), nhưng không khai lại và không nhắc. Lùi thường chạy ở phiên shell khác, sau khi đã hoàn PR: `$B` rỗng thì `docker cp -can.tsv ...` hỏng, `P` là command not found. `$B` mang dấu giờ lúc sao lưu mà hồ sơ không dặn ghi lại. Mục 5 (kiểm sau) cũng vậy: `do-gia-mot-dem.mjs` thoát 2 «thiếu DATABASE_URL» nếu không còn shell của mục 1. E7 che lỗi này: hàm `dau_lui()` trong do-tren-ban-chep.sh dòng 93 tự chèn `B=...`, dòng `P()` và `cd pipeline` trước khối 4, nên phép đo xanh trên một khối lệnh khác với khối người vận hành sẽ gõ. Theo AGENTS.md, cách lùi và lệnh kiểm sau là hai trong năm thứ bắt buộc của hồ sơ áp; mỗi khối cần tự chạy được.

### Ngoài-3 — Chú thích đầu tệp SQL sai trình tự
file:line: `_acceptance/gia-mot-dem-s01/ap-may-thu/dat-lai-gia-dem.sql:1` · severity: low · source: conventions

Chú thích ghi «Chạy ngay sau ba lượt transform, trước 300/400/410». Quyết định d-20261221T223625Z-15 đã bỏ ba lượt transform, và ap.md mục 1 ghi rõ «Không chạy ba transform thay bước này» vì transform hcmc tạo thêm 34 căn TP.HCM ngoài phạm vi. Đây là tệp ghi thẳng lên DB máy thu, và DB này tự đồng bộ lên cloud. Người vận hành làm theo chú thích sẽ làm đúng việc hồ sơ cấm. Sửa thành «chạy ngay sau dat-lai-gia-can.mjs».

### Ngoài-4 — Lệnh áp nuốt lỗi
file:line: `_acceptance/gia-mot-dem-s01/ap-may-thu/ap.md:25` · severity: medium · source: bugs

Khối áp kết thúc bằng `&& for f in 300_metrics 400_breakdowns 410_listing_stats 450_dq_checks; do P < sql/$f.sql; done`. Khối này không có `set -e` hay `|| break`. Người vận hành dán vào shell thường mà 300 (hoặc 400, 410) lỗi thì vòng vẫn chạy tiếp, và mã thoát là của 450. Đã thử đúng khuôn lệnh với bước đầu giả lỗi: zsh chạy đủ bốn bước, thoát 0; `bash -euo pipefail` dừng ở bước đầu, thoát 1.

Hậu quả: 300_metrics.sql (dòng 19) và 400_breakdowns.sql (dòng 7) mở đầu bằng TRUNCATE, không có BEGIN, và psql chạy autocommit. Lỗi ở câu INSERT sau đó để lại `market_metrics` hoặc `area_breakdowns` rỗng hay dở. Theo chính ap.md, đồng bộ cloud chạy mỗi 15 phút không có bước duyệt.

Hai lớp kiểm không bắt được:
- Mục 5 gọi `--kiem-sau` không kèm `--so-ap`. Khi đó do-gia-mot-dem.mjs chỉ kiểm giá căn và giá đêm; ADR, RevPAR chỉ in ra cho người so, nên lệnh vẫn thoát 0 khi bảng chỉ số hỏng.
- E5 và E7 chạy khối này qua `bash -euo pipefail` (hàm chay_khoi của do-tren-ban-chep.sh), tức là chặt hơn cách người chạy thật, nên phép đo che mất lỗi.

Vòng for của khối lùi (dòng 72) có cùng lỗi.

Cách sửa: thêm `|| break` kèm trả mã lỗi, hoặc bọc khối bằng `bash -euo pipefail`; và thêm `--so-ap _acceptance/gia-mot-dem-s01/ap-may-thu/ap.md` vào lệnh kiểm sau.

### Ngoài-5 — Ca CẢNH BÁO dùng fixture dựng tay
file:line: `pipeline/scripts/s01-gia.test.mjs:163` · severity: medium · source: measurement

Dòng 163-164 định nghĩa kqDoc/kqTrong là object viết tay đúng khuôn mà tongHopGia đọc ({gia, soDem, lyDo, nhan, nguon}). Cả ba lô ở dòng 167-186 chỉ dùng object này, kèm giaCu gõ tay. Không lô nào lấy kq từ bên ghi là giaMotDem(payload). AC-2 hứa «lượt transform in dòng CẢNH BÁO kèm số căn và nhãn lạ» và cảnh báo khi căn đang có giá bị trống. Không phép đo nào kiểm đầu ra đó: s01-gia.itest.mjs có chạy transform thật nhưng chỉ dùng tf.err/r.err làm thông điệp lỗi, không assert dòng «giá S01:» hay «CẢNH BÁO»; do-tren-ban-chep.sh cũng không. Nếu transform-airbnb.mjs hoặc transform-hcmc-simple.mjs nối sai giaCu (luôn null), không push dongGia, hay bỏ vòng console.warn, E2 vẫn xanh dù E2 khai transform-airbnb.mjs trong paths.

### Ngoài-6 — Không có đêm trống để đối chứng
file:line: `pipeline/scripts/s01-gia.itest.mjs:248` · severity: medium · source: measurement

Tiêu chí và tên ca hứa «transform về sau chỉ lấp đêm trống». cayCan (dòng 165-173) cấy cả 10 đêm với giaDem khác NULL, không có đêm price NULL. Assert cuối ở dòng 248 chỉ là loiDem(can, 500000) === null, tức không đêm nào đổi. Transform không đụng gì tới bảng nights (bỏ hẳn bước lấp) vẫn xanh. Lỗ này có thật: transform-hcmc-simple.mjs chỉ INSERT ... ON CONFLICT DO NOTHING, không có câu lấp đêm NULL, trong khi AC-4 ghi «đúng với cả transform-airbnb.mjs lẫn transform-hcmc-simple.mjs», và thước vẫn in 3/3. Thêm nữa, loiDem (dòng 180-190) chỉ dùng .some() và không kiểm số dòng: nếu các đêm bị mất ở bước cuối thì mảng rỗng cũng trả null (xanh), trong khi E4 hứa «10 đêm cũ vẫn 500.000».

### Ngoài-7 — Nhãn lỗi mặc định
file:line: `pipeline/scripts/s01-gia.test.mjs:61` · severity: low · source: measurement

kiemCa (dòng 55-62) trả «LAY DON GIA TRUOC GIAM» cho mọi giá trị sai không khớp hai nhánh trên, kể cả gia = null hay số bất kỳ, và không so với đơn giá in sẵn của ca. Test chiều đỏ ở dòng 92-97 chỉ đòi loi.has(ghim). Vì vậy bản phá «lấy đơn giá in sẵn» được tính là bị bắt đúng lý do dù nó hỏng vì lý do khác, ví dụ regex «đêm x» không khớp rồi trả null. E1 hứa ghim riêng cho bản lấy đơn giá in sẵn, nhưng nhãn này không phân biệt được. Bảng ca có sẵn cột đơn giá cao hơn (SO_DEM, phần tử thứ tư) để so mà không dùng.

### Ngoài-8 — Ca pdpBookIt null
file:line: `pipeline/scripts/s01-gia.itest.mjs:112` · severity: low · source: measurement

AC-3 hứa khối đặt phòng được lưu nguyên vẹn trong stg «kể cả khi khối ấy là null». Dòng 110 đọc SELECT payload->'pdpBookIt' AS dp, dòng 112 assert deepEqual(stg.dp, ca.bookIt). Với ca «khối đặt phòng null» (dòng 85, bookIt: null), pg trả null cho cả JSON null lẫn SQL NULL khi khoá không tồn tại. Bộ nạp làm rơi khoá pdpBookIt vẫn cho null === null, tức xanh. Muốn đo đúng lời hứa cần kiểm khoá có mặt, ví dụ payload ? 'pdpBookIt' hoặc jsonb_typeof(...) = 'null'. Ca này vẫn được đếm vào «v17 4/4».

### Ngoài-9 — Chiều đỏ của E3 không chạy bộ nạp bị phá
file:line: `pipeline/scripts/s01-gia.itest.mjs:95` · severity: low · source: measurement

E3 hứa hai chiều đỏ: «danh sách phiên bản trước vòng → ca 17 đỏ, ghim V17 BI TU CHOI» và «bản đọc pdpSections trước → bắt, ghim SAI THU TU KHOI». Chiều thứ nhất: kiemPhienBan (dòng 91) chỉ là ds.includes(17), và dòng 95 áp nó lên mảng [1..11] gõ ngay trong test. Assert này đúng theo định nghĩa, không chạy import-airbnb.mjs với danh sách cũ và không thể đỏ dù bộ nạp thay đổi thế nào. Chiều thứ hai: dòng 121 chỉ xác nhận hai ô giá của ca có số khác nhau (notEqual với caHai.mong). Không bản đọc đảo thứ tự nào chạy qua phép kiểm ở dòng 115-116 để chứng minh nó bị bắt với nhãn «SAI THU TU KHOI». Vế xanh vẫn chạy bộ nạp và transform thật; phần thiếu là căn cứ đỏ mà evals.yaml tuyên có.

Cụm ngoài vùng phủ: cluster: n-a (không đo được — không eval nào khai paths, hoặc dưới ngưỡng cụm).
