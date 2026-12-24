# Review findings: sua-thuoc-gt5-gom-tin (round 1)

## Trong hợp đồng

Không có.

## Ngoài hợp đồng — người quyết ở Gate 2

Các lỗi dưới đây nằm ngoài phạm vi đã duyệt ở Cổng Phạm vi và CHƯA qua bác bỏ đối kháng — người quyết, máy không sửa và không chấm thứ máy không được sửa.

- **paths của E3, E4 bỏ sót ba thước mà chính hàng này sửa (duong-noi.sh, phan-khu.sh, thuoc.sh)**
  Người dùng thấy gì: Nếu sau này có người sửa một trong ba phép đo này, hệ thống không tự đo lại, và bằng chứng cũ vẫn được coi là còn hiệu lực.
  Căn cứ: Chỉ ảnh hưởng khi có lần sửa sau, không chạm dữ liệu hay người dùng cuối, và đo lại bằng tay được trước khi bật tính năng.
  file: `_acceptance/sua-thuoc-gt5-gom-tin/evals.yaml:27`
  severity: medium
  Đề xuất: known-limits

- **Ngắt ca-bo.sh không dừng các thước đang chạy: chay-bo.sh thành tiến trình mồ côi, vẫn giữ và ghi DB thử**
  Người dùng thấy gì: Khi người vận hành ngắt lượt đo, các phần đo vẫn chạy ngầm; chạy lại ngay có thể ra kết quả đỏ giả hoặc số lẫn nhau, và máy bị chiếm thêm.
  Căn cứ: Chỉ đụng cơ sở dữ liệu thử, không mất dữ liệu thật, người vận hành chờ hoặc tự tắt tiến trình thừa rồi chạy lại được.
  file: `_acceptance/sua-thuoc-gt5-gom-tin/rang/ca-bo.sh:13`
  severity: medium
  Đề xuất: known-limits

- **Chú thích và thiết kế lệch với hợp đồng và mã: sai số AC của pham-vi.sh, sai số tệp thước được chép**
  Người dùng thấy gì: Người đọc lại hồ sơ có thể lần nhầm sang tiêu chí khác hoặc hiểu sai số phép đo được chép.
  Căn cứ: Chỉ là chữ ghi chú, không đổi kết quả đo nào và không người dùng nào gặp.
  file: `_acceptance/sua-thuoc-gt5-gom-tin/rang/pham-vi.sh:2`
  severity: low
  Đề xuất: wont-fix

- **Trap INT/TERM của ca-bo.sh không dừng được các luồng con: chay-bo.sh và transform chạy mồ côi, vẫn giữ DB thử**
  Người dùng thấy gì: Ngắt hoặc quá giờ lượt đo không dừng hẳn được nó; lượt chạy lại có thể bị lượt cũ phá và báo đỏ giả.
  Căn cứ: Chỉ đụng cơ sở dữ liệu thử, không mất dữ liệu thật, và tự gỡ được bằng cách tắt tiến trình thừa rồi chạy lại.
  file: `_acceptance/sua-thuoc-gt5-gom-tin/rang/ca-bo.sh:13`
  severity: medium
  Đề xuất: known-limits

- **Rào «KHÔNG ĐO ĐƯỢC: không đọc được oneinvest_may_thu» là mã chết vì moc() luôn trả 0**
  Người dùng thấy gì: Khi không đọc được bản chép dữ liệu, lượt đo không nói rõ là không đo được mà có thể báo đỏ, hoặc in ngày giờ để trống.
  Căn cứ: Chỉ xảy ra khi bản chép có sự cố, người đọc kết quả nhận ra được qua dòng ngày giờ trống và chạy lại, không mất dữ liệu.
  file: `_acceptance/sua-thuoc-gt5-gom-tin/rang/chay-bo.sh:17`
  severity: medium
  Đề xuất: known-limits

- **cong-tac.sh vẫn in XANH khi bước đo đột biến bị lỗi, dù không đột biến nào được chứng là bị bắt**
  Người dùng thấy gì: Nếu bước thử lỗi cố ý bị trục trặc, phép đo vẫn báo đạt dù chưa chứng minh được là nó bắt được lỗi; người xem phải tự tìm đủ hai dòng báo đã bắt lỗi.
  Căn cứ: Hậu quả đáng kể vì có thể tin nhầm trước khi bật gom tin, nhưng chỉ xảy ra khi có sự cố hạ tầng và kiểm được bằng mắt trong kết quả.
  file: `_acceptance/khoa-gom-hai-tang/probes/cong-tac.sh:52`
  severity: medium
  Đề xuất: known-limits

- **Đường chuẩn của cong-tac trong duong-noi và thuoc là origin/main đang trôi, trong khi mã đo ghim ở điểm rẽ hoặc sha GT17**
  Người dùng thấy gì: Sau này khi mã chung thay đổi, lượt đo lại có thể báo đỏ dù bản mã đang đo không đổi.
  Căn cứ: Hiện chưa hỏng, nếu xảy ra thì báo đỏ chứ không báo đạt nhầm, không chạm dữ liệu.
  file: `_acceptance/sua-thuoc-gt5-gom-tin/rang/chay-bo.sh:27`
  severity: low
  Đề xuất: known-limits

- **Hình dạng 4 (âm tính một mình, không ghim thông điệp): cong-tac.sh coi đột biến A, B là đã bị bắt cả khi phép so chết vì lỗi khác**
  Người dùng thấy gì: Phép đo có thể báo đạt cả khi phần thử lỗi cố ý bị hỏng giữa chừng, nên người ký không thể chỉ nhìn chữ đạt.
  Căn cứ: Có thể làm tin nhầm vào phép đo, nhưng chỉ khi có sự cố hạ tầng và phát hiện được bằng cách tìm hai dòng báo đã bắt lỗi.
  file: `_acceptance/khoa-gom-hai-tang/probes/cong-tac.sh:51`
  severity: medium
  Đề xuất: known-limits

- **Hình dạng 3 (đo có mặt thay vì quan hệ): bản chép DB trước và sau «cùng giờ dựng» chỉ được in ra, không được so**
  Người dùng thấy gì: Nếu bản chép dữ liệu bị dựng lại giữa lượt đo, hệ thống vẫn báo đạt; người đọc phải tự so hai dòng ngày giờ.
  Căn cứ: Trường hợp hiếm, so bằng mắt được ngay trong kết quả, không mất dữ liệu.
  file: `_acceptance/sua-thuoc-gt5-gom-tin/rang/chay-bo.sh:17`
  severity: low
  Đề xuất: known-limits

- **Hình dạng 5 (tuyên quét lớp, chỉ có điểm-case): tên ca hứa «đổi chỗ» dòng import nhưng ma trận không có ô đổi chỗ**
  Người dùng thấy gì: Tên một ca kiểm hứa nhiều hơn điều nó thật sự kiểm.
  Căn cứ: Chỉ là tên gọi của ca kiểm, trường hợp bị hứa thừa không nằm trong điều đã cam kết và người dùng không gặp.
  file: `_acceptance/khoa-gom-hai-tang/probes/gt5-cay-dot-bien.test.mjs:11`
  severity: low
  Đề xuất: wont-fix

- **Hình dạng 5 (thiếu ô trong ma trận đột biến × số lần khớp neo): không ca nào thử neo A khớp hai chỗ**
  Người dùng thấy gì: Một trường hợp chỗ cấy lỗi thử bị trùng hai nơi chưa được kiểm riêng, nên nếu công cụ xử lý sai ở đó thì chưa ai biết.
  Căn cứ: Chỉ là khoảng trống trong kiểm thử công cụ đo, không chạm dữ liệu hay người dùng, bổ sung sau rẻ.
  file: `_acceptance/sua-thuoc-gt5-gom-tin/rang/neo.mjs:61`
  severity: low
  Đề xuất: known-limits

Cụm ngoài vùng phủ: cluster: n-a (không đo được — không eval nào khai paths, hoặc dưới ngưỡng cụm).

