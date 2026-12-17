# Review findings: nhip-song-tach-slo (vòng 2)

## Trong hợp đồng

(không có)

## Ngoài hợp đồng — người quyết ở Gate 2

Các lỗi dưới đây nằm ngoài phạm vi đã duyệt ở Cổng Phạm vi và CHƯA qua bác bỏ đối kháng — người quyết, máy không sửa và không chấm thứ máy không được sửa.

- **Khối liveness chen giữa chú thích ON4 và khối s03, làm chú thích ON4 đứng sai chỗ**
  Người dùng thấy gì: Một chú thích trong mã nằm sai chỗ nên người đọc mã sau này có thể hiểu nhầm. Người dùng không thấy gì thay đổi, số liệu và hành vi vẫn đúng.
  Căn cứ: Không ảnh hưởng người dùng và không mất dữ liệu; chỉ gây hiểu nhầm nhẹ cho người đọc mã, sửa lúc nào cũng được.
  file: `pipeline/push-ops-facts.mjs`
  severity: low
  Đề xuất: wont-fix

- **Hình dạng 5 (quét lớp, không có số đếm ma trận viết trước): số ô của AC-1/AC-2 lấy từ chính độ dài mảng nên phép đếm không thể đỏ**
  Người dùng thấy gì: Bài kiểm tra không báo đỏ nếu sau này ai đó lỡ bỏ bớt một ô kiểm ở các mốc biên. Hiện từng ô đang có vẫn được kiểm đúng, nên hôm nay người dùng không bị ảnh hưởng.
  Căn cứ: Chỉ làm yếu lưới an toàn về sau, không sai kết quả hiện tại và không mất dữ liệu; nếu có lỗi thì sẽ lộ muộn hơn, sửa sau vẫn rẻ.
  file: `scripts/nhip-song.test.mjs`
  severity: low
  Đề xuất: known-limits

- **Hình dạng 5 (tuyên quét lớp/ma trận nhưng đo gộp): chiều đỏ «tính 22:00 hôm nay khi đã sau 0 giờ → ca 00:10 đỏ» không đỏ ở ca 00:10, và ma trận một test() không đo được «đỏ ở ca gọi tên»**
  Người dùng thấy gì: Cảnh báo kênh đứt qua nửa đêm vẫn chạy đúng. Chỉ là bài kiểm tra tự động báo lỗi ở ô khác chứ không đúng ô mô tả, nên khi có người làm hỏng đoạn này thì khó biết hỏng ở đâu.
  Căn cứ: Người dùng không thấy ảnh hưởng, chỉ khó dò lỗi hơn cho người bảo trì; nhẹ, và sửa sau không đắt.
  file: `scripts/nhip-song.test.mjs`
  severity: medium
  Đề xuất: known-limits

- **Hình dạng 5 (số assert bằng số phần tử, nhưng phần tử bị lặp): ma trận AC-3 «153 ô» có 9 ô trùng ở 07:00:00**
  Người dùng thấy gì: Bài so sánh với bộ canh chạy hiện có tự báo phủ 153 trường hợp nhưng thực tế chỉ 144 khác nhau. Kết quả báo kênh sống hay đứt không bị ảnh hưởng.
  Căn cứ: Không ảnh hưởng người dùng và không mất dữ liệu; chỉ là con số phủ ghi hơi cao, mọi trường hợp cần thiết vẫn được kiểm.
  file: `scripts/nhip-song.test.mjs`
  severity: low
  Đề xuất: wont-fix
