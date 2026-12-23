# Review findings: so-nguon-s11-s08-dung-trang-thai (round 1)

## Trong hợp đồng

Không có.

## Ngoài hợp đồng — người quyết ở Gate 2

Các lỗi dưới đây nằm ngoài phạm vi đã duyệt ở Cổng Phạm vi và CHƯA qua bác bỏ đối kháng — người quyết, máy không sửa và không chấm thứ máy không được sửa.

- **`paths` của E4 và E7 bỏ sót tệp mà chính eval đang đo, nên bằng chứng không bị coi là cũ khi tệp ấy đổi**
  Người dùng thấy gì: Sau này nếu có người sửa phần báo cáo ngày hay bảng nguồn trên trang Thu thập, hệ thống không tự đòi kiểm lại hai việc đã nghiệm thu này. Lỗi mới ở đó có thể lọt qua mà người vận hành chỉ thấy khi dùng.
  Căn cứ: Người dùng chưa gặp gì lúc này và không mất hay lộ dữ liệu; rủi ro chỉ nằm ở lần sửa sau, nên ghi nhận là hạn chế đã biết là đủ.
  file: `_acceptance/so-nguon-s11-s08-dung-trang-thai/evals.yaml`
  severity: low
  Đề xuất: known-limits

- **Phép đo «375 px không tràn ngang» của E7 đo sai phần tử nên không bao giờ đỏ (xanh oan)**
  Người dùng thấy gì: Việc kiểm trang Thu thập trên màn hình điện thoại luôn báo đạt dù trang có bị tràn ngang. Người vận hành mở bằng điện thoại có thể phải kéo ngang mới đọc hết thẻ mà không ai được báo trước.
  Căn cứ: Nếu có tràn thì chỉ bất tiện khi đọc trên màn hẹp, không sai số và không mất hay lộ dữ liệu; đợt này cũng không đổi giao diện của khối thẻ.
  file: `_acceptance/so-nguon-s11-s08-dung-trang-thai/probes/e7-chup.mjs`
  severity: medium
  Đề xuất: known-limits

- **Hình dạng 3 — assert "chuỗi có mặt" thay cho quan hệ nhãn–giá trị và dấu của biến động (E7, AC-7)**
  Người dùng thấy gì: Việc kiểm thẻ nguồn chỉ xem con số có xuất hiện đâu đó trên thẻ, nên thẻ hiện nhầm ô hoặc ngược chiều tăng giảm vẫn được báo đạt. Người vận hành có thể đọc sai tình hình thu mà không ai phát hiện.
  Căn cứ: Chưa thấy thẻ hiện sai và giao diện thẻ không đổi trong đợt này, không mất hay lộ dữ liệu; người ký có thể đối chiếu ảnh thẻ bằng mắt, siết phép kiểm sau cũng rẻ.
  file: `_acceptance/so-nguon-s11-s08-dung-trang-thai/probes/e7-chup.mjs`
  severity: medium
  Đề xuất: known-limits

- **Hình dạng 2 — fixture viết tay đúng khuôn bên đọc: dòng change_request_applies của lệnh bật lại S07 (E10, AC-9)**
  Người dùng thấy gì: Nếu sau này cách ghi lệnh bật lại nguồn thay đổi, việc kiểm vẫn báo đạt trong khi áp lại bản cập nhật có thể đưa S07 đã được người bật lại về trạng thái tạm dừng.
  Căn cứ: Hiện tại hành vi vẫn đúng, rủi ro chỉ xảy ra khi có đổi sau này và áp lại lần nữa, không mất dữ liệu và người vận hành bật lại được.
  file: `scripts/so-nguon-s08.test.mjs`
  severity: low
  Đề xuất: known-limits

Cụm ngoài vùng phủ: cluster: n-a (không đo được — không eval nào khai paths, hoặc dưới ngưỡng cụm).
