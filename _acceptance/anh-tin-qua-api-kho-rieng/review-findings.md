# Review findings: anh-tin-qua-api-kho-rieng

## Trong hợp đồng

(không có)

## Ngoài hợp đồng — người quyết ở Gate 2

Các lỗi dưới đây nằm ngoài phạm vi đã duyệt ở Cổng Phạm vi và CHƯA qua bác bỏ đối kháng — người quyết, máy không sửa và không chấm thứ máy không được sửa.

- **Đường ảnh mới không chặn ảnh tin S03, trái luật của data-api và docstring HT19 ngay trong listings.ts**
  Người dùng thấy gì: Khi kho ảnh riêng được bật, ảnh của tin nguồn nhóm cộng đồng có thể ra API công khai nếu khâu chọn ảnh chưa loại chúng. Hôm nay chưa có ảnh nào ra vì bảng ảnh và địa chỉ gốc chưa tồn tại trên cloud.
  Căn cứ: Chưa có ảnh nào lộ ra ngoài vì tính năng còn tắt, và việc chọn ảnh được công khai là việc của hàng dựng kho ảnh, nên ghi lại giới hạn rồi chặn trước khi bật là đủ.
  file: `data-api/src/routes/listings.ts`
  severity: medium
  Đề xuất: known-limits

- **README công khai của data-api còn ghi `media` «always null», chưa tả shape mảng ảnh**
  Người dùng thấy gì: Tài liệu công khai cho khách dùng API vẫn ghi phần ảnh luôn rỗng, nên khách không biết sau này sẽ có danh sách ảnh. Hiện chưa ai nhận được ảnh nên chưa gây hiểu sai thực tế.
  Căn cứ: Hậu quả nhẹ vì ảnh chưa bật trên cloud, khách chỉ đọc tài liệu cũ chứ không mất dữ liệu, và sửa tài liệu sau rất rẻ khi tính năng thật sự bật.
  file: `data-api/README.md`
  severity: low
  Đề xuất: known-limits

- **Hình dạng 4 (assertion âm tính một mình, không đối chứng dương): kiểm khoá nối với bảng media có thể đi qua mà không kiểm gì**
  Người dùng thấy gì: Phép kiểm khớp khoá giữa tin và ảnh có thể báo xanh mà không đối chiếu được tin nào nếu dữ liệu thử không có ảnh. Người dùng không thấy ảnh sai nhưng độ tin của phép kiểm yếu hơn vẻ ngoài.
  Căn cứ: Không ảnh hưởng người dùng trực tiếp vì chỉ làm phép kiểm lỏng hơn, và có thể siết lại sau mà không đụng dữ liệu hay giao diện.
  file: `data-api/test/anh-kho-rieng.test.ts`
  severity: medium
  Đề xuất: known-limits

- **Hình dạng 2 (fixture viết tay theo khuôn bên đọc, không đi vòng từ bộ ghi): bảng media_public và khoá nối lấy từ chính đầu ra của bộ đọc**
  Người dùng thấy gì: Phép kiểm hiện chỉ chứng minh phần đọc ảnh nhất quán với bảng giả lập, chưa chứng minh khớp với phần ghi ảnh thật sau này. Khi kho ảnh thật được dựng, phần ghép nối có thể lệch và ảnh không hiện.
  Căn cứ: Đây là điều đã khai từ đầu khi duyệt phạm vi và nếu lệch thì ảnh chỉ không hiện chứ không lộ hay mất dữ liệu, nên ghi giới hạn và đo lại khi kho ảnh thật có.
  file: `data-api/test/anh-kho-rieng.test.ts`
  severity: low
  Đề xuất: known-limits

Cụm ngoài vùng phủ: cluster: n-a (không đo được — không eval nào khai paths, hoặc dưới ngưỡng cụm).
