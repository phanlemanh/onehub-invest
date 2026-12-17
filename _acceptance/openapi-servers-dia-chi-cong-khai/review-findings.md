# Review findings: openapi-servers-dia-chi-cong-khai (round 1)

## Trong hợp đồng

(không có)

## Ngoài hợp đồng — người quyết ở Gate 2

Các lỗi dưới đây nằm ngoài phạm vi đã duyệt ở Cổng Phạm vi và CHƯA qua bác bỏ đối kháng — người quyết, máy không sửa và không chấm thứ máy không được sửa.

- **/v1/properties: tài liệu ghi trần limit 200, mã thật cắt ở 100**
  Người dùng thấy gì: Trang tra cứu API sẽ báo khách rằng mỗi trang lấy được tối đa 200 toà, trong khi thực tế chỉ trả tối đa 100. Khách có thể tưởng đã hết dữ liệu và dừng lấy trang sớm.
  Căn cứ: Khách đọc sai trần phân trang nên có thể bỏ sót dữ liệu mà không có lỗi nào báo. Tuy vậy không mất hay lộ dữ liệu, khách tự gặp lại khi thử, và sửa sau chỉ là đổi một con số trong tài liệu.
  file: `data-api/src/contract/openapi.ts`
  severity: medium
  Đề xuất: known-limits

- **/v1/listings: tài liệu không nói `project` và `minBelowMedianPct` đưa đường vào chế độ căn giá tốt**
  Người dùng thấy gì: Khách gọi lọc theo dự án sẽ âm thầm chỉ nhận các căn rẻ hơn mức giữa của dự án ít nhất 5%, và không có chỗ nào trong tài liệu cho họ biết điều đó. Họ dễ tưởng mình đã nhận mọi tin của dự án.
  Căn cứ: Kết quả thiếu mà không có dấu hiệu gì nên khách có thể hiểu sai thị trường. Dữ liệu không bị mất hay lộ, và bổ sung lời mô tả sau này rẻ.
  file: `data-api/src/contract/openapi.ts`
  severity: medium
  Đề xuất: known-limits

- **contract/openapi.ts nhập KIND từ routes/listings.ts: phụ thuộc đi ngược tầng, kéo theo db/client**
  Người dùng thấy gì: Người dùng cuối không thấy gì. Chỉ làm việc dựng và chạy thử tài liệu cần thêm một biến môi trường giả, và dễ gây vướng cho người sửa mã sau này.
  Căn cứ: Không ảnh hưởng khách hay dữ liệu, chỉ là sự gọn gàng nội bộ. Sửa cần dời mã qua lại giữa các tầng, tốn công hơn lợi ích trước mắt.
  file: `data-api/src/contract/openapi.ts`
  severity: low
  Đề xuất: wont-fix

- **Bản mô tả ghi trần limit của /v1/properties là 200, nhưng handler cắt ở 100**
  Người dùng thấy gì: Tài liệu hứa trang 200 toà nhưng khách chỉ nhận tối đa 100, nên khách có thể dừng phân trang sớm và bỏ sót dữ liệu mà không thấy báo lỗi.
  Căn cứ: Gây hiểu sai thầm lặng về độ đầy đủ của dữ liệu nhưng không mất hay lộ gì. Khách phát hiện được khi thử, và sửa sau chỉ là đổi một con số.
  file: `data-api/src/contract/openapi.ts`
  severity: medium
  Đề xuất: known-limits

- **Tham số `project` của /v1/listings bật chế độ «giá tốt» một cách ngầm, nhưng tài liệu không nói**
  Người dùng thấy gì: Khách lọc theo dự án nhận về một tập con đã lọc theo giá mà tài liệu không nói. Họ dễ hiểu nhầm đó là toàn bộ tin của dự án.
  Căn cứ: Kết quả hiểu sai nhưng không mất hay lộ dữ liệu, và khách thử lại sẽ thấy. Bổ sung mô tả sau này rẻ.
  file: `data-api/src/contract/openapi.ts`
  severity: low
  Đề xuất: known-limits

- **Hình dạng 3 — kiểm 'chuỗi có mặt' trong khi AC-9 hứa README nói đủ ba điều khớp với mã**
  Người dùng thấy gì: Bước tự kiểm tài liệu hướng dẫn chỉ dò vài từ khoá, nên nếu ai đó sau này xoá mất câu giải thích cách khai địa chỉ công khai thì kiểm tra vẫn báo đạt. Hiện tài liệu vẫn đúng, nhưng sai lệch về sau có thể không bị phát hiện.
  Căn cứ: Hậu quả nhẹ: chỉ ảnh hưởng độ chặt của khâu kiểm tài liệu, không làm sai dữ liệu hay hành vi người dùng, và người đọc review vẫn thấy được khi tài liệu đổi.
  file: `_acceptance/openapi-servers-dia-chi-cong-khai/probes/readme-lo-trinh.mjs`
  severity: low
  Đề xuất: known-limits

Cụm ngoài vùng phủ: cluster: n-a (không đo được — không eval nào khai paths, hoặc dưới ngưỡng cụm).
