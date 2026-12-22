# Review findings: gia-mot-dem-s01 — vòng 2

## Trong hợp đồng

Không có.

## Ngoài hợp đồng — người quyết ở Gate 2

Các lỗi dưới đây nằm ngoài phạm vi đã duyệt ở Cổng Phạm vi và CHƯA qua bác bỏ đối kháng — người quyết, máy không sửa và không chấm thứ máy không được sửa.

- **Khối lùi của ap.md không đặt lock_timeout, trong khi lệnh áp có và ghi rõ lý do**
  Người dùng thấy gì: Nếu lúc lùi giá đang có việc khác đọc bảng chỉ số lâu, lệnh lùi sẽ chờ không có hạn và trang Ops cùng cổng trên máy thu có thể treo theo trong lúc đó.
  Căn cứ: Không hỏng hay mất dữ liệu, thường tự hết sau một hai phút và người vận hành dừng lệnh rồi chạy lại được; chỉ gặp khi phải lùi.
  file: `_acceptance/gia-mot-dem-s01/ap-may-thu/ap.md`
  severity: low
  Đề xuất: known-limits

- **Hình dạng 5 (tuyên quét lớp nhưng chỉ có điểm-case): do-tren-ban-chep.sh tuyên «mỗi lý do dừng của lệnh áp có một ca đỏ» nhưng hai chốt chống tệp SQL tự đóng giao dịch không có ca nào**
  Người dùng thấy gì: Nếu sau này chốt giữ việc áp giá theo kiểu được cả hoặc không ghi gì bị hỏng, bộ kiểm vẫn báo đạt và người vận hành có thể áp dở dang mà không biết trước.
  Căn cứ: Hiện chưa gây hại cho người dùng và đã có bản sao lưu cùng đường lùi; chỉ là phép kiểm còn thiếu, bổ sung sau được và không tốn nhiều.
  file: `_acceptance/gia-mot-dem-s01/ap-may-thu/do-tren-ban-chep.sh`
  severity: low
  Đề xuất: known-limits

- **Rào DB của itest và script đo dùng danh sách chặn hai tên, trong khi pattern của kho là chỉ cho phép oneinvest_suite_* (r1 · tệp đã đổi)**
  Người dùng thấy gì: Nếu người chạy trỏ nhầm bộ kiểm vào một kho dữ liệu khác hai tên bị chặn, bộ kiểm sẽ ghi thật và đổi giá, xoá bảng chỉ số ở đó.
  Căn cứ: Chỉ xảy ra khi trỏ nhầm, nhưng khi xảy ra thì hỏng dữ liệu thật và khó gỡ, trong khi chặn lại rẻ; người ký nên cân nhắc làm sớm.
  file: `pipeline/scripts/s01-gia.itest.mjs`
  severity: medium
  Đề xuất: known-limits

- **Khối lùi và khối kiểm sau trong ap.md dùng biến và hàm chỉ có ở khối khác; thước E7 tự bơm phần thiếu nên không bắt được (r1 · tệp đã đổi)**
  Người dùng thấy gì: Người vận hành mở cửa sổ mới để lùi hoặc kiểm sau khi áp sẽ gặp lệnh không chạy được, và phải tự tìm lại chỗ để bản sao lưu.
  Căn cứ: Không tự làm hỏng dữ liệu nhưng làm chậm việc lùi đúng lúc số sai đang hiện công khai; sửa hồ sơ thì rẻ.
  file: `_acceptance/gia-mot-dem-s01/ap-may-thu/ap.md`
  severity: medium
  Đề xuất: known-limits

- **Chú thích đầu dat-lai-gia-dem.sql chỉ sai trình tự áp, trái với ap.md (r1 · tệp đã đổi)**
  Người dùng thấy gì: Người vận hành đọc ghi chú đầu tệp có thể chạy thêm bước mà hồ sơ áp cấm, làm xuất hiện thêm căn ngoài phạm vi.
  Căn cứ: Chỉ là một dòng ghi chú sai, sửa rất rẻ, nhưng làm theo thì ảnh hưởng dữ liệu tự lên cổng công khai.
  file: `_acceptance/gia-mot-dem-s01/ap-may-thu/dat-lai-gia-dem.sql`
  severity: low
  Đề xuất: known-limits

- **Lệnh áp nuốt lỗi của 300/400/410: vòng for trong ap.md không dừng và thoát 0, kiểm sau cũng xanh (r1 · tệp đã đổi)**
  Người dùng thấy gì: Nếu một bước tính chỉ số lỗi lúc áp, lệnh vẫn báo như thành công và bảng chỉ số trống hoặc dở có thể tự lên cổng công khai.
  Căn cứ: Hậu quả nặng và người dùng cổng không tự gỡ được, dù chỉ xảy ra khi có lỗi lúc áp; sửa trước lượt áp thì rẻ nên người ký nên cân nhắc.
  file: `_acceptance/gia-mot-dem-s01/ap-may-thu/ap.md`
  severity: medium
  Đề xuất: known-limits

- **Hình dạng 2 (fixture viết tay đúng khuôn bên đọc): ca báo cáo CẢNH BÁO của AC-2 nạp kết quả dựng tay, không đi qua giaMotDem hay transform (r1)**
  Người dùng thấy gì: Nếu sau này lượt cập nhật giá ngừng in cảnh báo, bộ kiểm vẫn báo đạt và người vận hành không biết căn nào bị mất giá.
  Căn cứ: Chưa thấy người dùng bị ảnh hưởng hôm nay; đây là thiếu lưới bắt lỗi về sau, bổ sung được khi cần.
  file: `pipeline/scripts/s01-gia.test.mjs`
  severity: medium
  Đề xuất: known-limits

- **Hình dạng 4 (assertion âm tính một mình): AC-4 «transform chỉ lấp đêm trống» chỉ đo vế không ghi đè, không có đêm trống nào để đối chứng (r1 · tệp đã đổi)**
  Người dùng thấy gì: Đêm chưa có giá có thể không được điền giá, nhất là ở TP.HCM, mà bộ kiểm không phát hiện.
  Căn cứ: Giá căn trên thẻ không bị sai vì việc này; phần ảnh hưởng chỉ là đêm trống và có thể làm rõ sau.
  file: `pipeline/scripts/s01-gia.itest.mjs`
  severity: medium
  Đề xuất: known-limits

- **Hình dạng 4 (không ghim được thông điệp): «LAY DON GIA TRUOC GIAM» là nhánh mặc định của kiemCa, mọi kiểu sai đều nhận nhãn này (r1)**
  Người dùng thấy gì: Khi bộ kiểm giá báo đỏ, lý do ghi ra có thể không đúng nguyên nhân; người dùng cổng không thấy gì khác.
  Căn cứ: Chỉ ảnh hưởng người bảo trì lúc dò lỗi, giá sai vẫn bị bắt.
  file: `pipeline/scripts/s01-gia.test.mjs`
  severity: low
  Đề xuất: wont-fix

- **Hình dạng 4 (assertion âm tính một mình): ca pdpBookIt = null so null với null, không phân biệt «lưu nguyên null» với «mất khoá» (r1 · tệp đã đổi)**
  Người dùng thấy gì: Nếu bộ nạp bỏ mất phần khối đặt phòng đang trống, bộ kiểm không nhận ra; giá hiện ra cho người dùng không đổi.
  Căn cứ: Phần bị bỏ sót vốn không mang giá nên hậu quả gần như không có.
  file: `pipeline/scripts/s01-gia.itest.mjs`
  severity: low
  Đề xuất: wont-fix

- **Hình dạng 1 (đo chỉ dẫn thay vì đầu ra): chiều đỏ của E3 kiểm mảng hằng gõ tay và dữ liệu ca, không chạy bộ nạp hay bộ đọc bị phá (r1 · tệp đã đổi)**
  Người dùng thấy gì: Bộ kiểm chưa chứng minh được rằng nó sẽ phát hiện khi bản thu mới bị từ chối hoặc giá bị lấy sai chỗ.
  Căn cứ: Hành vi hiện tại vẫn được kiểm trên đường chạy thật; chỉ thiếu bằng chứng cho khả năng bắt lỗi về sau.
  file: `pipeline/scripts/s01-gia.itest.mjs`
  severity: low
  Đề xuất: known-limits

## Chi tiết kỹ thuật của các mục ngoài hợp đồng mới ở vòng 2

### Khối lùi thiếu lock_timeout
file:line: `_acceptance/gia-mot-dem-s01/ap-may-thu/ap.md:107` · severity: low · source: conventions

Lệnh áp (ap-mot-giao-dich.mjs dòng 39-40) đặt `SET LOCAL lock_timeout = '120s'`, vì TRUNCATE ba bảng chỉ số phải chờ khi có phiên khác đang đọc; quá hạn thì lùi hết. Khối lùi ở mục 4 cũng UPDATE listing_records và nights rồi chạy 300, 400, 410 (cùng các TRUNCATE ấy) trong một giao dịch. Sau `BEGIN;` ở dòng 107 không có lock_timeout, và lời văn không dặn chờ dòng `sync xong` như mục 1.

Hậu quả: nếu lượt đẩy cloud hay một phiên khác đang giữ khoá đọc trên market_metrics, area_breakdowns hoặc listing_stats, lệnh lùi chờ không có hạn. Trong lúc chờ, nó giữ khoá các dòng giá đã UPDATE, và yêu cầu ACCESS EXCLUSIVE của nó làm mọi câu đọc đến sau trên bảng ấy phải xếp hàng, nên trang Ops và cổng trên máy thu treo theo. Pha đọc của lượt đẩy cloud trong nhật ký 22/12 dài 32 đến 75 giây, nên ca thường gặp tự hết; phiên giữ khoá lâu hơn thì không có gì chặn.

Không làm hỏng dữ liệu. Hướng sửa: thêm `SET LOCAL lock_timeout = '120s';` ngay sau `BEGIN;` của khối lùi cho cùng khuôn với lệnh áp, kèm một câu nói quá hạn thì chưa ghi gì và chạy lại sau.

### Hai chốt chống tệp SQL tự đóng giao dịch không có ca đỏ
file:line: `_acceptance/gia-mot-dem-s01/ap-may-thu/do-tren-ban-chep.sh:7` · severity: low · source: measurement

Chú thích đầu tệp (dòng 7-9) tuyên: «Mỗi lý do dừng của lệnh áp (bước SQL hỏng, CẢNH BÁO, sáu ô số lệch) và của lệnh lùi (...) có một ca đỏ», và chỉ khai một ngoại lệ là chờ khoá quá 120 giây. Đối chiếu với ap-mot-giao-dich.mjs, lệnh áp còn hai lý do dừng khác. Dòng 29-31: «DỪNG: <tệp> tự mở hay đóng giao dịch — không ghi gì», thoát 2. Dòng 79: ném lỗi «giao dịch bị đóng giữa chừng — có tệp SQL tự COMMIT». Chế độ `lui` (dòng 103-128) chỉ có bốn ca cho lệnh áp: 410 vướng CHECK, nhãn lạ, sáu ô lệch, một ô lệch. Không ca nào cấy tệp SQL có BEGIN/COMMIT, cũng không có ca nào ở s01-gia.test.mjs hay s01-gia.itest.mjs. Hai chốt này giữ lời hứa «một giao dịch, dừng thì không ghi gì» khi 300/400/410 đổi khuôn: hiện 410_listing_stats.sql tự có BEGIN/COMMIT ở dòng 10 và 29, và docSql phải gỡ hai dòng ấy bằng regex. Bỏ hoặc làm hỏng cả hai chốt thì E7 vẫn xanh. Danh sách ca là điểm-case, không phải ma trận toàn phần của các lý do dừng, và phần thiếu không được khai. Các lỗi đo-lường còn sống ở s01-gia.test.mjs và s01-gia.itest.mjs (Ngoài-5 tới Ngoài-9) đã có sổ từ vòng 1 nên không báo lại; itest chỉ đổi dòng rào tên DB.

Cụm ngoài vùng phủ: cluster: n-a (không đo được — không eval nào khai paths, hoặc dưới ngưỡng cụm).
