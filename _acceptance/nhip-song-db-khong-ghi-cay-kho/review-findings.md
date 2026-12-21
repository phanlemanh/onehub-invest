# Review findings: nhip-song-db-khong-ghi-cay-kho (round 5)

## Trong hợp đồng

(không có)

## Ngoài hợp đồng — người quyết ở Gate 2

Các lỗi dưới đây nằm ngoài phạm vi đã duyệt ở Cổng Phạm vi và CHƯA qua bác bỏ đối kháng — người quyết, máy không sửa và không chấm thứ máy không được sửa.

- **Tệp test mới có lệnh phá nhưng không có rào chotDbThu, chạy trần là nối và ghi vào DB máy thu :5433**
  Người dùng thấy gì: Nếu ai đó chạy trần tệp test này mà không qua lớp bọc, nó có thể dựng rồi xoá một lược đồ tạm ngay trên DB dùng chung của máy thu. Dữ liệu thật không bị đụng tới nhưng có thể làm vướng các lượt khác đang chạy.
  Căn cứ: Hậu quả giới hạn ở lược đồ tạm và chỉ xảy ra khi chạy sai cách, nhưng nó chạm DB dùng chung nên đáng có một việc riêng để thêm rào.
  file: `pipeline/lib/ops-facts-moc.test.mjs`
  severity: medium
  Đề xuất: new-contract

- **do-truoc-sua.sh ghi đè hai tệp mã đang theo dõi rồi `git checkout HEAD --`, làm mất sửa chưa commit mà không báo**
  Người dùng thấy gì: Người chạy script đo này lúc đang có sửa chưa lưu ở hai tệp đẩy số liệu sẽ mất phần sửa đó mà không được báo. Chỉ ảnh hưởng người chạy tay script này.
  Căn cứ: Script chỉ chạy tay khi cần đo lại, không nằm trong luồng chấm hay chạy thật, và người dùng cuối không bao giờ gặp.
  file: `_acceptance/nhip-song-db-khong-ghi-cay-kho/rang/do-truoc-sua.sh`
  severity: medium
  Đề xuất: known-limits

- **Định nghĩa records24h đẩy lên cloud nay khác items24h của app, nhưng chỗ khai cặp khớp chưa cập nhật**
  Người dùng thấy gì: Tài liệu vận hành vẫn nói số bản thu 24 giờ trên cloud và trên app tính cùng cách, trong khi bản có mốc nay thêm đầu trên. Người đọc có thể hiểu sai nếu thấy hai số lệch nhau chút ít.
  Căn cứ: Chỉ là ghi chú chưa khớp, số liệu không sai và người xem tự đối chiếu được, sửa chữ về sau rất rẻ.
  file: `scripts/lib/ops-local.mjs`
  severity: low
  Đề xuất: known-limits

- **Chú thích nới trần SLT-DC-10 ghi «chờ Mạnh duyệt» và trỏ một sổ không có trên nhánh này**
  Người dùng thấy gì: Người đọc mã sẽ tưởng việc nới thời hạn đo chưa được duyệt và không tìm ra căn cứ, dù lời duyệt đã có trong sổ của hàng này.
  Căn cứ: Chỉ gây hiểu nhầm khi đọc mã, không ảnh hưởng chạy thật, sửa lại chữ chú thích bất cứ lúc nào.
  file: `pipeline/scripts/transform-zalo-loai-tin-doi-chieu.test.mjs`
  severity: low
  Đề xuất: known-limits

- **do-truoc-sua.sh xoá không báo các sửa chưa commit ở hai tệp mã sản phẩm**
  Người dùng thấy gì: Chạy script đo trước-sửa khi hai tệp đẩy số liệu đang có sửa dở sẽ làm mất phần sửa dở đó mà không cảnh báo.
  Căn cứ: Chỉ người chạy tay script này mới gặp, không có dữ liệu người dùng nào bị mất, và lỗi đã được ghi lại từ vòng trước.
  file: `_acceptance/nhip-song-db-khong-ghi-cay-kho/rang/do-truoc-sua.sh`
  severity: low
  Đề xuất: known-limits

- **Nới TRAN_10 lên 240 s làm expected của hồ sơ đã ký slt-dc-cham-va-giu-khoa-33033 sai so với đầu ra thật**
  Người dùng thấy gì: Lần chấm lại hồ sơ cũ về khoá lưới sẽ báo lệch chữ dù phép đo vẫn xanh, gây một lượt chấm đỏ giả.
  Căn cứ: Chỉ làm một lượt chấm lại hồ sơ khác đỏ giả, không ảnh hưởng người dùng, sửa một dòng chữ là xong.
  file: `pipeline/scripts/transform-zalo-loai-tin-doi-chieu.test.mjs`
  severity: low
  Đề xuất: known-limits

- **Hình dạng 5 (tuyên quét LỚP nhưng chỉ có điểm-case): phép đo nói bản tin có «hai khối có cửa sổ thời gian», nhưng khối s03 cũng đếm 7 ngày theo now() của DB và không ca nào chạm tới**
  Người dùng thấy gì: Số bài 7 ngày của nhóm S03 trên bản tin vận hành vẫn tính theo giờ hiện tại nên hai lần chụp cùng mốc có thể lệch nhau chút ít. Việc này chỉ làm phép đo chập chờn, không ảnh hưởng người dùng cuối.
  Căn cứ: Launchd thật không đặt mốc nên số vẫn đúng với người xem, chỉ phép đo lặp lại mới có thể lệch.
  file: `pipeline/lib/ops-facts-moc.test.mjs`
  severity: low
  Đề xuất: known-limits

- **Hình dạng 3 (assert «chuỗi có mặt» trong khi lời hứa là quan hệ giữa các giá trị): do-truoc-sua.sh hứa bản cũ đỏ «vì records24h S03 lệch» nhưng chỉ grep tên ca và chuỗi mốc M1**
  Người dùng thấy gì: Script đo có thể in «đạt» dù bản cũ đỏ vì khối khác chứ không đúng vì số bản thu S03 lệch. Chỉ làm người đọc tin chắc hơn mức nó chứng minh.
  Căn cứ: Script này chỉ là công cụ tay phụ, các ca test chính đã kiểm giá trị cụ thể, nên hậu quả nhẹ và người đọc tự soát được.
  file: `_acceptance/nhip-song-db-khong-ghi-cay-kho/rang/do-truoc-sua.sh`
  severity: low
  Đề xuất: known-limits

⚠ Cụm ngoài vùng phủ: 5/8 lỗi rơi vào file không bộ đo nào phủ (_acceptance/nhip-song-db-khong-ghi-cay-kho/rang/do-truoc-sua.sh, pipeline/scripts/transform-zalo-loai-tin-doi-chieu.test.mjs) — dừng và quyết: mở rộng hợp đồng hay rút phạm vi.
