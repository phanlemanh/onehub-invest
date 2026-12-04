# Review findings: data-api-nguon-an-dong-khi-so-rong (round 1)

## Trong hợp đồng

(không có finding nào map được vào AC)

## Ngoài hợp đồng — người quyết ở Gate 2

Các lỗi dưới đây nằm ngoài phạm vi đã duyệt ở Cổng Phạm vi và CHƯA qua bác bỏ đối kháng — người quyết, máy không sửa và không chấm thứ máy không được sửa.

- **Export listingsRoute còn sót, không nơi nào dùng sau khi chuyển sang taoListingsRoute/taoApp**
  Người dùng thấy gì: Còn một đoạn mã thừa không ai gọi tới. Người dùng API không thấy gì khác và không có tin nguồn ẩn nào lọt ra.
  Căn cứ: Không ảnh hưởng người dùng và không làm lộ dữ liệu, chỉ là mã dư; dọn sau rất rẻ nên không cần mở việc riêng.
  file: `data-api/src/routes/listings.ts`
  severity: low
  Đề xuất: wont-fix

- **Đo CHỈ DẪN thay vì ĐẦU RA: kiểm «/openapi.json ghi 503 HIDDEN_SOURCES_NOT_CONFIGURED» bằng đếm chuỗi trong mã nguồn app.ts, tính cả comment**
  Người dùng thấy gì: Phép kiểm tài liệu API có thể báo đạt dù một trong hai đường quên ghi mã báo lỗi 503. Hiện tài liệu vẫn đúng, chỉ là sau này sửa sai có thể không bị bắt.
  Căn cứ: Hiện không ảnh hưởng người dùng nào vì tài liệu đang đủ; rủi ro chỉ là bỏ sót lỗi tài liệu về sau, người dùng tự thấy thiếu và báo lại được, sửa sau không đắt.
  file: `_acceptance/data-api-nguon-an-dong-khi-so-rong/probes/pham-vi.mjs`
  severity: medium
  Đề xuất: known-limits

- **Assert «chuỗi có mặt» trong khi lời hứa là QUAN HỆ: README phải ghi 503 ĐI KÈM mã HIDDEN_SOURCES_NOT_CONFIGURED cho /v1/listings**
  Người dùng thấy gì: Phép kiểm hướng dẫn sử dụng chỉ xem có chữ 503 và tên mã lỗi ở đâu đó, không kiểm hai thứ đi cùng nhau. Hướng dẫn hiện đúng, nhưng sau này ghi sai mã có thể không bị phát hiện.
  Căn cứ: Hướng dẫn hiện đúng nên người dùng chưa gặp vấn đề; nếu sau này lệch thì chỉ gây hiểu nhầm về mã lỗi, đọc lại và sửa được, chi phí thấp.
  file: `_acceptance/data-api-nguon-an-dong-khi-so-rong/probes/pham-vi.mjs`
  severity: medium
  Đề xuất: known-limits

Cụm ngoài vùng phủ: cluster: n-a (không đo được — không eval nào khai paths, hoặc dưới ngưỡng cụm).
