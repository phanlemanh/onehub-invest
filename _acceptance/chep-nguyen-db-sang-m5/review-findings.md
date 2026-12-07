# Review findings: chep-nguyen-db-sang-m5 (round 1)

## Trong hợp đồng

(không có finding nào map được vào AC)

## Ngoài hợp đồng — người quyết ở Gate 2

Các lỗi dưới đây nằm ngoài phạm vi đã duyệt ở Cổng Phạm vi và CHƯA qua bác bỏ đối kháng — người quyết, máy không sửa và không chấm thứ máy không được sửa.

- **cdm_that gắn cứng CDM_DAY=P4 làm mặc định trong config.yaml dùng chung, phép kiểm chủ khoá s4 thành vô nghĩa**
  Người dùng thấy gì: Một phiên khác không giữ khoá vẫn có thể chạy lượt chép DB thật trên máy thu nếu không đặt biến tên dãy. Khi hàng chuyển sang dãy khác, lệnh kiểm cũng báo đỏ oan.
  Căn cứ: Hậu quả nhẹ: chỉ ảnh hưởng người vận hành nội bộ, không mất hay lộ dữ liệu, và sửa lại sau rẻ.
  file: `_acceptance/config.yaml`
  severity: medium
  Đề xuất: known-limits

- **Bước áp `cai` báo đã sao lưu kể cả khi không có tệp nào được sao lưu**
  Người dùng thấy gì: Khi M5 chưa có bản nhận cũ, lệnh cài vẫn báo đã sao lưu một tệp không tồn tại. Về sau lệnh lùi sẽ báo không có bản sao lưu.
  Căn cứ: Chỉ gây nhầm lẫn thông tin ở lần cài đầu, không mất dữ liệu, và thực tế M5 đã có bản cũ nên ít khi gặp.
  file: `scripts/chep-db-sang-m5-kiem.mjs`
  severity: low
  Đề xuất: known-limits

- **Lỗi ghi tệp dump (ví dụ hết đĩa) làm tiến trình sập, để lại bản dump đủ dữ liệu tầng A trên đĩa**
  Người dùng thấy gì: Nếu đĩa máy thu đầy lúc dump, lệnh sập và để lại tệp dump dở có dữ liệu nhạy cảm trên đĩa máy thu. Phải xoá tay thư mục lượt đó.
  Căn cứ: Dữ liệu vẫn nằm trên máy thu của chính chủ, hiếm gặp và tự xoá tay được, nên nhẹ với người dùng.
  file: `scripts/chep-db-sang-m5.mjs`
  severity: medium
  Đề xuất: known-limits

- **Phép kiểm E6 vẫn báo ĐẠT phần khoá đẩy khi khoá đẩy không xác thực được**
  Người dùng thấy gì: Phép kiểm có thể báo đạt dù khoá đẩy hỏng hẳn, nên chưa chứng minh được rằng chính dòng giới hạn khoá mới là thứ chặn. Việc chặn lệnh lạ vẫn có tác dụng.
  Căn cứ: Không ảnh hưởng người dùng cuối hay dữ liệu, chỉ làm bằng chứng kiểm yếu hơn, và thêm một ca đối chứng sau này rẻ.
  file: `scripts/chep-db-sang-m5-kiem.mjs`
  severity: medium
  Đề xuất: known-limits

- **Khoá lượt của bước nhận có kẽ hở: lượt thứ hai xoá khoá của lượt đang chạy**
  Người dùng thấy gì: Nếu hai lệnh tới M5 trùng một khoảnh khắc, chúng có thể chạy song song và lệnh lùi có thể đổi tên DB giữa lúc đang nhận. Hiếm khi xảy ra vì chỉ một người vận hành.
  Căn cứ: Rất hiếm gặp với một người vận hành, thử lại được, và DB đang dùng không bị đè.
  file: `scripts/chep-db-sang-m5-nhan.sh`
  severity: low
  Đề xuất: known-limits

- **`cai` in «sao lưu bản cũ» kể cả khi không sao lưu gì**
  Người dùng thấy gì: Lệnh cài báo đã sao lưu bản cũ dù không có bản nào, nên lời báo sai và lệnh lùi sau đó báo thiếu bản sao lưu.
  Căn cứ: Chỉ là thông báo sai ở ca hiếm, không mất dữ liệu, và dễ nhận ra khi đọc kết quả.
  file: `scripts/chep-db-sang-m5-kiem.mjs`
  severity: low
  Đề xuất: known-limits

- **Hình dạng 4 (âm tính một mình): bộ đếm lệnh docker luôn bằng 0 mà không có đối chứng dương nào cho thấy bộ đếm ghi được**
  Người dùng thấy gì: Các phép kiểm khẳng định không có lệnh nguy hiểm nào được chạy có thể xanh dù bộ đếm hỏng. Hành vi thật của sản phẩm không đổi.
  Căn cứ: Chỉ làm bằng chứng kiểm kém tin cậy, không tác động người dùng hay dữ liệu, và bổ sung đối chứng sau rẻ.
  file: `scripts/chep-db-sang-m5.itest.mjs`
  severity: high
  Đề xuất: known-limits

- **Hình dạng 4 (âm tính một mình): ba ca «khoá đẩy bị từ chối» qua với mọi lỗi kết nối, không có đối chứng dương qua khoá đẩy**
  Người dùng thấy gì: Ba phép thử từ chối của khoá đẩy báo đạt cả khi chỉ vì không kết nối được M5, nên chưa phân biệt được bị chặn đúng hay mất kết nối.
  Căn cứ: Rủi ro nằm ở bằng chứng chứ không ở dữ liệu người dùng, và thêm một ca đối chứng dương là việc nhỏ.
  file: `scripts/chep-db-sang-m5-kiem.mjs`
  severity: high
  Đề xuất: known-limits

- **Hình dạng 3 (chuỗi có mặt thay cho quan hệ giá trị): mục «giây chặng dump đo được» chỉ được kiểm bằng sự có mặt của cụm chữ**
  Người dùng thấy gì: Tài liệu vận hành có thể thiếu con số giây chặng dump thật mà phép kiểm vẫn báo đạt. Người vận hành chưa biết lệnh chép mất bao lâu.
  Căn cứ: Chỉ thiếu thông tin tham khảo, không ảnh hưởng chạy hay dữ liệu, và điền số vào tài liệu sau rất rẻ.
  file: `scripts/chep-db-sang-m5-kiem.mjs`
  severity: high
  Đề xuất: known-limits

- **Hình dạng 4: assert «băm authorized_keys giả trước = sau» không bao giờ có thể đỏ**
  Người dùng thấy gì: Một phép kiểm chứng minh lệnh cài không sửa tệp khoá của M5 luôn xanh, nên không bắt được lỗi nếu có.
  Căn cứ: Không đổi hành vi sản phẩm; chỉ làm bằng chứng kém hơn, và phép kiểm khác đã canh phần chính.
  file: `scripts/chep-db-sang-m5.test.mjs`
  severity: medium
  Đề xuất: known-limits

- **Hình dạng 2 (fixture viết tay đúng khuôn bên đọc): đầu ra của lệnh cài trên M5 do stub tự dựng**
  Người dùng thấy gì: Phép thử dùng đầu ra giả của lệnh cài trên M5, nên lệch định dạng thật có thể không bị bắt. Lần cài thật trên M5 sẽ lộ ra.
  Căn cứ: Lệnh cài chạy một lần có người xem kết quả, nên lỗi sẽ thấy ngay và sửa được, hậu quả nhẹ.
  file: `scripts/chep-db-sang-m5.test.mjs`
  severity: low
  Đề xuất: known-limits

Cụm ngoài vùng phủ: cluster: n-a (không đo được — không eval nào khai paths, hoặc dưới ngưỡng cụm).
