# Review findings: db-tu-khoi-dong (round 3)

## Trong hợp đồng

Không có.

## Ngoài hợp đồng — người quyết ở Gate 2

Các lỗi dưới đây nằm ngoài phạm vi đã duyệt ở Cổng Phạm vi và CHƯA qua bác bỏ đối kháng — người quyết, máy không sửa và không chấm thứ máy không được sửa.

- **E10 đọc scripts/check-db-autostart.sh nhưng không khai tệp đó trong paths**
  Người dùng thấy gì: Sau này nếu bộ kiểm tự khởi động của cơ sở dữ liệu có thêm hay đổi chế độ, phép thử bảo vệ máy thu có thể không được chạy lại, và kết quả đạt cũ vẫn được coi là còn đúng.
  Căn cứ: Hiện chưa gây hại gì cho dữ liệu, chỉ có thể để lọt một thay đổi về sau; ghi lại thành hạn chế đã biết là đủ và bổ sung sau cũng rẻ.
  file: `_acceptance/db-tu-khoi-dong/evals.yaml`
  severity: medium
  Đề xuất: known-limits

- **Hai khoá config cũ db_autostart_restart và db_autostart_cleanup còn lại, không qua rào vai M5**
  Người dùng thấy gì: Ai đó dùng lại lối gọi cũ trên máy thu vẫn có thể dựng môi trường thử đặc quyền ngay cạnh cơ sở dữ liệu thật, đi vòng qua rào mới đặt.
  Căn cứ: Chỉ xảy ra khi có người cố ý gọi lối cũ, không phép chấm nào đang dùng nó và chưa mất hay lộ dữ liệu; nên ghi rõ hạn chế, dọn sau cũng rẻ.
  file: `_acceptance/config.yaml`
  severity: low
  Đề xuất: known-limits

- **E10 thiếu scripts/check-db-autostart.sh trong paths dù ca thử đọc tệp đó**
  Người dùng thấy gì: Khi bộ kiểm tự khởi động đổi chế độ, phép thử của rào bảo vệ máy thu có thể không chạy lại, nên bằng chứng xanh cũ vẫn được giữ.
  Căn cứ: Rào hiện tại vẫn chặn đúng, người dùng không bị ảnh hưởng và sửa sau rẻ; cùng một hạn chế với mục t1.
  file: `_acceptance/db-tu-khoi-dong/evals.yaml`
  severity: low
  Đề xuất: known-limits

- **Hình dạng 1 (đo chỉ dẫn thay vì đầu ra): ca «chế độ ngoài hai chế độ» rút danh sách từ dòng hướng dẫn, không từ các nhánh `case` thật**
  Người dùng thấy gì: Nếu sau này thêm một chế độ kiểm mới mà quên ghi vào dòng hướng dẫn, phép thử có thể không phát hiện việc chế độ đó được phép chạy ngoài ý muốn.
  Căn cứ: Hiện hai danh sách đang khớp nhau nên chưa có lỗi xảy ra, chỉ là rủi ro khi sửa đổi về sau; ghi lại để người sửa sau biết.
  file: `_acceptance/db-tu-khoi-dong/rang/tren-m5.test.mjs`
  severity: low
  Đề xuất: known-limits

- **Hình dạng 2 (fixture viết tay đúng khuôn bên đọc): tên hai ảnh Docker chép tay trong ca thử, không đối chiếu với DIND_IMG/APP_IMG của script kiểm**
  Người dùng thấy gì: Nếu sau này đổi phiên bản phần mềm dùng để thử mà chỉ sửa một chỗ, máy có thể lặng lẽ tải thêm từ mạng, trái với lời hứa là thiếu thì dừng.
  Căn cứ: Hiện hai nơi đang khớp nhau, không mất hay lộ dữ liệu, hậu quả nhẹ và chỉ phát sinh khi có người đổi phiên bản; sửa sau rẻ.
  file: `_acceptance/db-tu-khoi-dong/rang/tren-m5.test.mjs`
  severity: low
  Đề xuất: known-limits

⚠ Cụm ngoài vùng phủ: 3/5 lỗi rơi vào file không bộ đo nào phủ (_acceptance/db-tu-khoi-dong/evals.yaml, _acceptance/config.yaml) — dừng và quyết: mở rộng hợp đồng hay rút phạm vi.
