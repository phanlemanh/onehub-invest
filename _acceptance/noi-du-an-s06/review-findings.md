# Review findings: noi-du-an-s06 (round 2)

## Trong hợp đồng

(không có)

## Ngoài hợp đồng — người quyết ở Gate 2

Các lỗi dưới đây nằm ngoài phạm vi đã duyệt ở Cổng Phạm vi và CHƯA qua bác bỏ đối kháng — người quyết, máy không sửa và không chấm thứ máy không được sửa.

- **E10 gắn vào AC-8 (ranh giới ghi bảng) nhưng đo hồi quy suite, trái với chú thích «không đổi điều đo của AC nào»**
  Người dùng thấy gì: Người ký có thể đọc nhầm rằng tiêu chí về ranh giới ghi dữ liệu cũng đòi một lượt chạy thử dữ liệu thật dài khoảng 74 phút. Việc này không làm sai dữ liệu hay tính năng nào.
  Căn cứ: Chỉ là chú thích hồ sơ dễ gây hiểu nhầm, không ảnh hưởng dữ liệu hay người dùng cuối, và Mạnh sẽ xem lại ở Cổng Bằng chứng.
  file: `_acceptance/noi-du-an-s06/evals.yaml`
  severity: low
  Đề xuất: known-limits

- **Bằng chứng E7 vòng 2 không ghi sha, còn dòng khoá s4 lại trỏ worktree của DS2**
  Người dùng thấy gì: Tệp bằng chứng không tự cho thấy nó chạy trên đúng bản mã, và còn để lộ đường dẫn thư mục máy trên kho công khai. Kết quả đo và dữ liệu không bị ảnh hưởng.
  Căn cứ: Hậu quả nhẹ: sha đã có trong sổ chạy nên người soát vẫn kiểm được, không mất hay lộ dữ liệu nhạy cảm, và lần chạy sau tự ghi đủ hơn.
  file: `_acceptance/noi-du-an-s06/evidence/E7-may-thu-20261218T080829Z.txt`
  severity: low
  Đề xuất: wont-fix

- **Bằng chứng E7 ghi một lượt itest thoát 1 trong cùng phiên, nhưng run-log không có dòng nào cho lượt đó (r1)**
  Người dùng thấy gì: Hồ sơ bằng chứng có lẫn một lượt chạy thử bị đỏ mà sổ không ghi. Người ký có thể tưởng mọi lượt trên máy thu đều xanh. Kết quả nghiệm thu của tính năng không bị ảnh hưởng.
  Căn cứ: Chỉ làm người ký đọc hồ sơ dễ hiểu lầm, không mất hay lộ dữ liệu của người dùng, và bổ sung dòng ghi chú sau này rất rẻ.
  file: `_acceptance/noi-du-an-s06/evidence/E7-may-thu-20261218T021057Z.txt`
  severity: low
  Đề xuất: known-limits

- **Hồ sơ E7 ghi itest rc=1 và lượt bọc thoát 1, nhưng run-log và decisions chỉ ghi E7 thoát 0 (r1)**
  Người dùng thấy gì: Hồ sơ nghiệm thu im lặng về một lượt chạy thử bị đỏ, nên chưa rõ đó là lỗi môi trường hay lỗi mã. Người ký có thể ký khi chưa biết điều này.
  Căn cứ: Rủi ro nằm ở việc người ký thiếu thông tin chứ không ở dữ liệu người dùng, và chỉ cần ghi lại nguyên nhân là xong, chi phí thấp.
  file: `_acceptance/noi-du-an-s06/evidence/E7-may-thu-20261218T021057Z.txt`
  severity: medium
  Đề xuất: known-limits

- **Hình dạng 4 (âm tính một mình): «--to-quyet / --kiem-quyet không ghi» chỉ đo bằng số dòng, không có ca đỏ nào cho thấy phép đo bắt được một lần ghi (r1 · tệp đã đổi)**
  Người dùng thấy gì: Phép kiểm rằng hai lệnh dựng và kiểm tờ không ghi gì có thể bỏ sót trường hợp lệnh sửa dòng cũ mà không thêm dòng mới. Hiện chưa có bằng chứng lệnh làm vậy.
  Căn cứ: Lỗi chỉ lộ khi mã sau này vô tình thêm lệnh ghi, hậu quả là một lần sửa nhầm dữ liệu nội bộ, và có thể siết phép kiểm sau với chi phí nhỏ.
  file: `pipeline/tests/noi-du-an-s06-quyet.itest.mjs`
  severity: low
  Đề xuất: known-limits

- **Hình dạng 4 (âm tính một mình): E7 kiểm «0 nút đúc thiếu xã» và «0 mã đã nối bị đổi nút» mà không ép tập được kiểm phải khác rỗng (r1)**
  Người dùng thấy gì: Phép đo cuối có thể báo đạt khi không có nút hay mã nào được kiểm, nếu cách ghi dữ liệu đổi về sau. Lần chạy hiện tại có đủ số liệu thật nên kết quả vẫn đáng tin.
  Căn cứ: Chỉ có thể báo xanh giả trong tương lai nếu cách ghi đổi, không ảnh hưởng người dùng hôm nay, và thêm điều kiện kiểm khác rỗng rất rẻ.
  file: `pipeline/scripts/do-noi-s06.mjs`
  severity: low
  Đề xuất: known-limits

⚠ Cụm ngoài vùng phủ: 2/2 lỗi rơi vào file không bộ đo nào phủ (_acceptance/noi-du-an-s06/evals.yaml, _acceptance/noi-du-an-s06/evidence/E7-may-thu-20261218T080829Z.txt) — dừng và quyết: mở rộng hợp đồng hay rút phạm vi.
