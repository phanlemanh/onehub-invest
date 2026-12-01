## Trong hợp đồng

(không có)

## Ngoài hợp đồng — người quyết ở Gate 2

Các lỗi dưới đây nằm ngoài phạm vi đã duyệt ở Cổng Phạm vi và CHƯA qua bác bỏ đối kháng — người quyết, máy không sửa và không chấm thứ máy không được sửa.

- **chupPublic giờ ghi DDL lên public: hàm chứng «không ca nào chạm public» tự chạm public và che chính lỗi nó phải bắt**
  Người dùng thấy gì: Phép kiểm dùng trong các bộ test để chứng minh bộ test không đụng vào dữ liệu công khai nay yếu đi một chút, vì chính bước chuẩn bị đã sửa cấu trúc trước khi so. Người dùng cuối không thấy gì, chỉ là một lỗi kiểu này có thể lọt qua khi chạy test.
  Căn cứ: Chỉ ảnh hưởng độ nhạy của bộ test nội bộ, không làm mất hay lộ dữ liệu của người dùng, và sửa lại sau này không tốn nhiều.
  file: `pipeline/scripts/vong-doi-fixture.mjs`
  severity: medium
  Đề xuất: known-limits

- **chupPublic nay ném lỗi trên DB chung :5433 chưa áp 140, làm đỏ các suite chạy ngoài db-thu**
  Người dùng thấy gì: Trong khoảng từ lúc gộp tới lúc áp cấu trúc mới lên máy thu, một số bộ test của hàng khác có thể báo đỏ vì lý do không liên quan tới hàng đó. Người dùng cuối không bị ảnh hưởng, chỉ làm người chấm mất công tìm nguyên nhân.
  Căn cứ: Tạm thời và tự hết khi áp xong lên máy thu, không mất dữ liệu, người chấm chạy lại được; chỉ cần ghi chú để tránh nhầm.
  file: `pipeline/scripts/vong-doi-fixture.mjs`
  severity: medium
  Đề xuất: known-limits

- **chupPublic sửa public trước khi chụp, nên lần chụp «sau» che mất việc test làm mất cột cadence_hours/slo_hours**
  Người dùng thấy gì: Nếu một ca test lỡ làm mất hai cột nhịp thu và hạn độ tươi ở bảng công khai, phép kiểm cuối vẫn báo xanh vì tự thêm lại. Lỗi đó sẽ không bị phát hiện qua test, nhưng không ảnh hưởng trực tiếp người dùng.
  Căn cứ: Rủi ro chỉ là bỏ sót một lỗi hiếm trong test, không mất dữ liệu thật, và có thể sửa sau với chi phí thấp.
  file: `pipeline/scripts/vong-doi-fixture.mjs`
  severity: medium
  Đề xuất: known-limits

- **Hình dạng 4 — assertion âm tính một mình: E11 chỉ đo «fail 0» và không có đối chứng nào cho thấy bản chép đã mang migration 140 (r3)**
  Người dùng thấy gì: Phép kiểm phụ «thêm cột mới không làm hỏng các ca chạy trên dữ liệu thật» có thể báo xanh dù cơ sở dữ liệu thử chưa có cột mới. Việc cảnh báo độ tươi S02 vẫn được kiểm riêng trên bản chép dữ liệu thật đã áp cột mới, nên tính năng không bị ảnh hưởng.
  Căn cứ: Hậu quả nhẹ: không mất hay lộ dữ liệu, chỉ là một lớp kiểm phụ kém chặt, phần chính đã có phép đo riêng trên dữ liệu thật; ghi lại để sau này siết nếu cần.
  file: `_acceptance/slo-s02-tam-ngay-canh-bao-dem-dau/evals.yaml`
  severity: medium
  Đề xuất: known-limits

- **moTaLoi ưu tiên e.code hơn e.message: lỗi SQL của pg chỉ còn in mỗi mã SQLSTATE (r2)**
  Người dùng thấy gì: Khi phép đo độ tươi hỏng vì lỗi truy vấn cơ sở dữ liệu, người vận hành chỉ thấy một mã lỗi ngắn mà không thấy câu giải thích. Việc cảnh báo vẫn nổ đúng (lệnh vẫn báo lỗi), nhưng tra nguyên nhân sẽ chậm hơn.
  Căn cứ: Hậu quả nhẹ: cảnh báo không bị nuốt, không mất hay lộ dữ liệu, chỉ khó đoán nguyên nhân hơn một chút và người vận hành tra được mã lỗi; sửa sau rẻ nên ghi hạn chế đã biết rồi ship.
  file: `scripts/check-freshness.mjs`
  severity: medium
  Đề xuất: known-limits

⚠ Cụm ngoài vùng phủ: 3/3 lỗi rơi vào file không bộ đo nào phủ (pipeline/scripts/vong-doi-fixture.mjs) — dừng và quyết: mở rộng hợp đồng hay rút phạm vi.
