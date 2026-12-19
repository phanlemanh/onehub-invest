# Review findings: khoa-gom-hai-tang (round 8)

## Trong hợp đồng

## Ngoài hợp đồng — người quyết ở Gate 2

Các lỗi dưới đây nằm ngoài phạm vi đã duyệt ở Cổng Phạm vi và CHƯA qua bác bỏ đối kháng — người quyết, máy không sửa và không chấm thứ máy không được sửa.

- **Vế «khác lượt bật» của E7 vẫn đo bằng offer_id, không đo thành phần tin như vế bằng đường chuẩn mới sửa**
  Người dùng thấy gì: Phép kiểm khi tắt công tắc lại có thể báo đạt dù cách gom tin không đổi, chỉ đổi mã tin. Người dùng vẫn thấy các tin gom đúng, nhưng phép kiểm yếu hơn lời hứa.
  Căn cứ: Không làm sai dữ liệu người dùng thấy, chỉ làm một đối chứng phụ kém chặt; sửa sau không đắt.
  file: `_acceptance/khoa-gom-hai-tang/probes/duong-noi.sh`
  severity: medium
  Đề xuất: known-limits

- **so-sanh nhận chế độ lạ vẫn thoát 0 với dòng «đạt: … đối chứng dương»**
  Người dùng thấy gì: Nếu người chạy kiểm gõ sai tên chế độ so sánh, lệnh vẫn báo xanh. Người dùng cuối không bị ảnh hưởng, chỉ người chấm có thể tin nhầm một kết quả.
  Căn cứ: Không đụng dữ liệu hay màn hình của người dùng, chỉ là lỗi gõ của người chạy kiểm, và tự lộ ra khi đọc kết quả.
  file: `_acceptance/khoa-gom-hai-tang/probes/gt5-db.mjs`
  severity: low
  Đề xuất: known-limits

- **Đối chứng «tắt lại khác lượt bật» so theo offer_id, nên chỉ cần mã tin đổi là đạt dù thành phần tin không đổi**
  Người dùng thấy gì: Phép kiểm có thể báo đạt dù tắt công tắc không thật sự đổi cách gom, chỉ vì mã tin đổi. Tin hiển thị cho người dùng vẫn đúng.
  Căn cứ: Hậu quả chỉ là một đối chứng phụ kém chặt, không mất hay lộ dữ liệu, và sửa sau không tốn.
  file: `_acceptance/khoa-gom-hai-tang/probes/duong-noi.sh`
  severity: medium
  Đề xuất: known-limits

- **Hình dạng 4 (khẳng định âm một mình, đỗ vì rỗng): ca «hoà số bài» luôn return sớm, không đo được luật hoà nào**
  Người dùng thấy gì: Khi hai tin cũ có số bài chung bằng nhau, chưa có phép kiểm nào xác nhận mã nào được giữ. Người dùng có thể thấy mã tin đổi bất ngờ ở các ca hoà hiếm.
  Căn cứ: Chỉ ảnh hưởng ca hoà hiếm, đường nối vẫn còn nên không mất dữ liệu; bổ sung phép kiểm sau không đắt.
  file: `_acceptance/khoa-gom-hai-tang/probes/gt5-duong-noi.test.mjs`
  severity: high
  Đề xuất: known-limits

- **Hình dạng 3 (đo chuỗi có mặt thay cho quan hệ): đối chứng dương «khác lượt bật» so offer_id, không so thành phần tin**
  Người dùng thấy gì: Phép kiểm tắt công tắc có thể xanh dù cách gom không đổi, chỉ đổi mã tin. Người dùng không thấy khác biệt trong tin hiển thị.
  Căn cứ: Không làm sai dữ liệu người dùng, chỉ làm một đối chứng phụ kém chặt; sửa sau rẻ.
  file: `_acceptance/khoa-gom-hai-tang/probes/duong-noi.sh`
  severity: medium
  Đề xuất: known-limits

- **Hình dạng 4 (khẳng định âm một mình): chế độ so-sanh mới `thanh-phan` không có chiều đỏ nào chứng minh nó bắt được lệch**
  Người dùng thấy gì: Phép so thành phần tin khi tắt công tắc chưa có ca thử cho thấy nó biết báo đỏ khi lệch. Nếu nó hỏng, người chấm có thể tin nhầm là đạt.
  Căn cứ: Không ảnh hưởng dữ liệu người dùng, chỉ là độ tin cậy của phép kiểm; thêm ca thử đỏ sau tốn ít.
  file: `_acceptance/khoa-gom-hai-tang/probes/gt5-db.mjs`
  severity: medium
  Đề xuất: known-limits

- **Gom tầng một bỏ qua loại tin: hai bài cùng chữ, khác bán/thuê vẫn vào một tin (r7)**
  Người dùng thấy gì: Nếu một người đăng cùng một nội dung vào nhóm bán và nhóm thuê mà bài không ghi rõ bán hay thuê, hai bài có thể bị gộp thành một tin, nên tin thuê nằm trong tin bán hoặc ngược lại.
  Căn cứ: Trường hợp hiếm và công tắc gom hai tầng còn tắt trên máy thu, nên chưa ai thấy tin sai; tắt công tắc là tách lại được và sửa sau không đắt.
  file: `pipeline/lib/gom-tin-hai-tang.mjs`
  severity: medium
  Đề xuất: known-limits

- **Hình dạng 1: đo chữ của câu SQL thay vì đầu ra khi chạy câu đó (r7)**
  Người dùng thấy gì: Một ca kiểm tra chỉ đọc chữ của câu truy vấn từ điển phân khu, nên nếu câu đó lệch ý đồ mà vẫn còn các cụm chữ cần tìm thì ca vẫn báo xanh.
  Căn cứ: Việc đọc phân khu đã có lệnh kiểm riêng chạy trên dữ liệu thật nên rủi ro thấp, và sai sót nếu có chỉ làm tin gom lệch chứ không mất dữ liệu.
  file: `pipeline/scripts/gom-tin-phan-khu.test.mjs`
  severity: low
  Đề xuất: wont-fix

- **Hình dạng 1: grep mã nguồn mau-giu-rieng.mjs thay vì đo payload nó sinh ra (r7)**
  Người dùng thấy gì: Một ca kiểm tra việc che tên nguồn chỉ đọc chữ trong mã chứ không đo nội dung thật gửi đi, nên mã gọi sai chỗ vẫn có thể qua.
  Căn cứ: Đã có lệnh quét riêng trên nội dung gửi đi làm lớp chắc hơn, nên ca này chỉ là lớp phụ; sửa thêm tốn công mà ít thêm an toàn.
  file: `_acceptance/khoa-gom-hai-tang/probes/gt5-quet-ten.test.mjs`
  severity: low
  Đề xuất: wont-fix

- **Hình dạng 4: khẳng định âm đứng một mình cho đuôi căn S10.06 (r7)**
  Người dùng thấy gì: Một ca kiểm tra mã căn dạng S10.06 chỉ khẳng định kết quả khác với S10 chứ không ghim đúng giá trị, nên bộ tìm mã trả sai vẫn có thể qua.
  Căn cứ: Ma trận chính đã kiểm đúng giá trị cho mã có đuôi tương tự, nên rủi ro còn lại nhỏ và sửa sau rất rẻ.
  file: `pipeline/scripts/gom-tin-ma.test.mjs`
  severity: low
  Đề xuất: wont-fix

⚠ Cụm ngoài vùng phủ: 6/6 lỗi rơi vào file không bộ đo nào phủ (_acceptance/khoa-gom-hai-tang/probes/duong-noi.sh, _acceptance/khoa-gom-hai-tang/probes/gt5-db.mjs, _acceptance/khoa-gom-hai-tang/probes/gt5-duong-noi.test.mjs) — dừng và quyết: mở rộng hợp đồng hay rút phạm vi.
