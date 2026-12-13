# Review findings: data-api-khoa-thu-du-lieu-mau

## Trong hợp đồng

Không có.

## Ngoài hợp đồng — người quyết ở Gate 2

Các lỗi dưới đây nằm ngoài phạm vi đã duyệt ở Cổng Phạm vi và CHƯA qua bác bỏ đối kháng — người quyết, máy không sửa và không chấm thứ máy không được sửa.

- **App's copy of the key format no longer matches data-api, and the PB16 sync test cannot catch it**
  Người dùng thấy gì: Trang Khách API trên Ops vẫn sinh khoá theo khuôn cũ, nên chưa thể cấp khoá thử từ đó. Chưa có gì hỏng ngay, nhưng khi làm việc cấp khoá thử thì hai bên có thể đã lệch nhau mà bài kiểm không báo.
  Căn cứ: Hậu quả nhẹ và chưa ai gặp: Ops chưa cấp khoá thử, và việc này sẽ lộ ra ngay khi làm việc cấp khoá thử. Ghi lại để việc đó xử lý thì rẻ hơn sửa bây giờ.
  file: `app/src/lib/khoa-khach.ts`
  severity: medium
  Đề xuất: known-limits

- **The DatasetMismatch response component is declared in OpenAPI but no operation references it**
  Người dùng thấy gì: Trang tài liệu cho nhà phát triển có khai mã lỗi báo bản chạy nhầm dữ liệu, nhưng không hiện nó dưới đường gọi nào. Người đọc tài liệu khó biết đường nào có thể trả lỗi này.
  Căn cứ: Chỉ ảnh hưởng độ đầy đủ của tài liệu, không làm sai dữ liệu hay chặn ai gọi API. Đối tác tự tra lại được và sửa sau cũng không đắt.
  file: `data-api/src/contract/openapi.ts`
  severity: low
  Đề xuất: known-limits

- **docker-compose: volume pgdata đã có từ trước PB31 không có dòng dấu, nên bản API bị đổi sang test và không khởi động sau khi nâng cấp**
  Người dùng thấy gì: Ai đã chạy bản Docker mẫu trước đây rồi cập nhật sẽ thấy dịch vụ API tắt ngay khi khởi động, và các khoá đã tạo trước đó không dùng được. Họ phải tự dựng lại dữ liệu mới chạy được.
  Căn cứ: Gây kẹt thật nhưng chỉ cho người dùng bản mẫu cũ, không mất dữ liệu quý và tự gỡ được bằng cách dựng lại. Chỉ cần ghi chú nâng cấp là đủ.
  file: `data-api/docker-compose.yml`
  severity: medium
  Đề xuất: known-limits

- **README mục Authentication vẫn hướng dẫn tạo khoá thật để gọi localhost:3001, mà bản Docker Quick Start nay là bản mẫu, nên mọi lời gọi trả 401**
  Người dùng thấy gì: Người làm theo từng bước ở mục Authentication trên bản Docker mẫu sẽ bị từ chối ở mọi lời gọi dữ liệu mà không rõ vì sao. Phải đọc sang mục khoá thử mới biết cách làm đúng.
  Căn cứ: Chỉ gây bối rối lúc làm quen, không mất dữ liệu, và mục khoá thử bên dưới đã chỉ cách đúng. Sửa câu chữ sau rất rẻ.
  file: `data-api/README.md`
  severity: low
  Đề xuất: known-limits

- **loaiKhoa phân loại theo tiền tố, nên khoá thật có phần ngẫu nhiên bắt đầu bằng 'test_' bị coi là khoá thử và luôn bị từ chối ở bản live**
  Người dùng thấy gì: Về lý thuyết, một khoá thật có thể tình cờ mang dạng khoá thử và bị từ chối vĩnh viễn ở bản thật. Khả năng này cực nhỏ, và khi gặp chỉ cần cấp khoá khác.
  Căn cứ: Xác suất khoảng một phần tỷ mỗi khoá, không mất dữ liệu, và khách chỉ cần xin khoá mới. Chi phí sửa vượt xa hậu quả.
  file: `data-api/src/lib/khoa-khach.ts`
  severity: low
  Đề xuất: wont-fix

- **Hình dạng 3 — chỉ kiểm chuỗi có mặt, trong khi lời hứa là quan hệ «DATASET_MISMATCH gắn với 503» trong /openapi.json**
  Người dùng thấy gì: Bài kiểm tài liệu vẫn xanh dù không đường gọi nào khai lỗi báo nhầm dữ liệu. Nếu sau này tài liệu bị sai kiểu này thì bài kiểm sẽ không cảnh báo.
  Căn cứ: Không ảnh hưởng người dùng API hôm nay, chỉ làm lưới an toàn của tài liệu lỏng hơn. Có thể siết lại khi chỉnh tài liệu mà không rủi ro dữ liệu.
  file: `data-api/test/khoa-thu-tai-lieu.test.ts`
  severity: medium
  Đề xuất: known-limits

Cụm ngoài vùng phủ: cluster: n-a (không đo được — không eval nào khai paths, hoặc dưới ngưỡng cụm).
