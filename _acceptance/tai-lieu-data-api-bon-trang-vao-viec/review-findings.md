# Review findings: tai-lieu-data-api-bon-trang-vao-viec (round 2)

## Trong hợp đồng

(không có finding nào map được vào AC)

## Ngoài hợp đồng — người quyết ở Gate 2

Các lỗi dưới đây nằm ngoài phạm vi đã duyệt ở Cổng Phạm vi và CHƯA qua bác bỏ đối kháng — người quyết, máy không sửa và không chấm thứ máy không được sửa.

- **Bảng mã lỗi trang Xác thực thiếu mã 503 AUTH_UNAVAILABLE mà tầng khoá vẫn trả**
  Người dùng thấy gì: Khi kho khoá tạm thời không tới được, khách nhận một mã lỗi 503 mà trang Xác thực không giải thích. Khách vẫn gọi lại được sau ít phút nhưng phải tự đoán ý nghĩa.
  Căn cứ: Hậu quả nhẹ vì chỉ là thiếu một dòng giải thích cho lỗi tạm thời, khách tự khắc phục bằng cách thử lại, và trang Mã lỗi đầy đủ đã được xếp vào việc kế tiếp.
  file: `data-api/src/docs/pages.ts`
  severity: low
  Đề xuất: known-limits

- **Bảng mã lỗi trang Xác thực thiếu ba mã 503 mà tầng khoá, lớp, hạn mức thật sự trả**
  Người dùng thấy gì: Vài lỗi tạm thời của máy chủ (kho khoá hoặc bộ đếm lượt gọi không tới được) không có trên trang tài liệu. Khách gặp thì không tra được ý nghĩa, nhưng gọi lại sau là thường qua.
  Căn cứ: Chỉ thiếu thông tin tra cứu cho các lỗi hiếm và tự hết khi thử lại, không mất hay lộ dữ liệu, và việc làm trang Mã lỗi đầy đủ đã có hàng riêng.
  file: `data-api/src/docs/pages.ts`
  severity: low
  Đề xuất: known-limits

- **Phép thử chiều đỏ «ba dạng mang tên S03» trong E10 luôn đạt, không kiểm được gì**
  Người dùng thấy gì: Dòng bằng chứng nói bộ quét bắt được ba dạng tên nguồn thực ra không chứng minh gì thêm. Việc chặn tên nguồn thật trên tài liệu vẫn hoạt động đúng.
  Căn cứ: Người dùng không bị ảnh hưởng vì bộ quét vẫn bắt đúng tên nguồn; chỉ là một dòng bằng chứng nghe chắc hơn thực tế, sửa sau không tốn kém.
  file: `scripts/data-api-docs-ten-nguon.mjs`
  severity: low
  Đề xuất: known-limits

- **Hình dạng 4 (âm tính một mình): bộ đếm truy vấn của AC-2 không có đối chứng dương rằng nó đếm được**
  Người dùng thấy gì: Bài kiểm tra khẳng định trang tài liệu không chạm cơ sở dữ liệu nhưng bộ đếm của nó chưa được thử là đếm được. Trang hiện vẫn không chạm DB.
  Căn cứ: Rủi ro thấp vì có lớp kiểm khác chặn gián tiếp; chỉ ảnh hưởng độ tin cậy của bài kiểm về sau và có thể bổ sung khi chạm lại tệp.
  file: `data-api/test/docs.test.ts`
  severity: low
  Đề xuất: known-limits

- **Hình dạng 4 (âm tính một mình): kiểm thoát HTML của gốc lạ chỉ đòi chuỗi vắng mặt**
  Người dùng thấy gì: Bài kiểm chưa chứng minh một địa chỉ gốc có ký tự lạ được hiển thị an toàn trên trang, chỉ chứng minh ký tự nguy hiểm không xuất hiện nguyên dạng. Khách bình thường không gặp trường hợp này.
  Căn cứ: Chỉ ảnh hưởng ca gốc bất thường, không mất hay lộ dữ liệu, và bổ sung vế kiểm sau rất rẻ.
  file: `data-api/test/docs.test.ts`
  severity: low
  Đề xuất: known-limits

- **Hình dạng 3 (đo chuỗi có mặt khi lời hứa là quan hệ): ở AC-7, vế mã HTTP của cặp (HTTP, code) được viết tay**
  Người dùng thấy gì: Nếu sau này mã trạng thái của API đổi mà trang tài liệu không đổi theo, bài kiểm có thể không báo. Hiện tại trang đang ghi đúng.
  Căn cứ: Không có hại hôm nay; chỉ là lưới an toàn cho thay đổi tương lai còn lỏng, sửa sau không đắt.
  file: `data-api/test/docs.test.ts`
  severity: low
  Đề xuất: known-limits

- **Hình dạng 4 (không ghim thông điệp): chiều đỏ «mục đang xem sai» của AC-1 chỉ đòi có lỗi bất kỳ**
  Người dùng thấy gì: Bài kiểm chưa chứng minh chắc rằng nó bắt được trường hợp đánh dấu sai mục đang xem trên thanh điều hướng. Khách vẫn thấy mục đang xem đúng.
  Căn cứ: Hậu quả gần như không có với người dùng và các nhánh khác đã có kiểm chặt, nên chi phí sửa vượt lợi ích.
  file: `data-api/test/docs.test.ts`
  severity: low
  Đề xuất: wont-fix

Cụm ngoài vùng phủ: cluster: n-a (không đo được — không eval nào khai paths, hoặc dưới ngưỡng cụm).
