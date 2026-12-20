# Review findings: thuoc-van-hanh-nguon-kho (vòng 2)

## Trong hợp đồng

(không có finding nào map được vào AC)

## Ngoài hợp đồng — người quyết ở Gate 2

Các lỗi dưới đây nằm ngoài phạm vi đã duyệt ở Cổng Phạm vi và CHƯA qua bác bỏ đối kháng — người quyết, máy không sửa và không chấm thứ máy không được sửa.

- **API GET /api/v1/ops/collections gọi docNguonKho không bọc lỗi, khác trang dùng bản an toàn**
  Người dùng thấy gì: Nếu việc đọc số nguồn kho gặp lỗi, cả bảng dữ liệu của trang Thu thập qua API sẽ báo lỗi, không riêng khối Nguồn kho. Trang web thì vẫn hiện phần còn lại.
  Căn cứ: Chỉ xảy ra khi cơ sở dữ liệu lỗi hiếm, người dùng tải lại là hết, và phần trang web chính vẫn dùng được.
  file: `app/src/lib/collections-api.ts`
  severity: low
  Đề xuất: known-limits

- **Chuỗi lỗi DB thô đi qua prop xuống client component**
  Người dùng thấy gì: Khi đọc nguồn kho lỗi, câu báo lỗi kỹ thuật của cơ sở dữ liệu có thể nằm trong dữ liệu gửi tới trình duyệt dù màn hình không hiện ra. Chỉ người vận hành đã đăng nhập mới thấy được.
  Căn cứ: Trang chỉ dành cho người vận hành đăng nhập và câu lỗi không chứa dữ liệu nhạy cảm đã chốt, nên hậu quả nhẹ và sửa sau cũng rẻ.
  file: `app/src/lib/nguon-kho.ts`
  severity: low
  Đề xuất: known-limits

- **NguonKhoSkeleton được export nhưng không nơi nào dùng**
  Người dùng thấy gì: Khối Nguồn kho không có khung chờ khi đang tải, trang hiện cả khối một lần khi dữ liệu về xong. Người dùng không thấy sai số liệu nào.
  Căn cứ: Chỉ là chênh lệch về giao diện lúc tải, không mất hay sai dữ liệu, và sửa không đáng công.
  file: `app/src/components/ops/collections/nguon-kho.tsx`
  severity: low
  Đề xuất: wont-fix

- **Khối «Nguồn kho» lấy bản mới nhất của từng nguồn trong 8 ngày, không lấy theo lượt đo mới nhất: thẻ cũ còn hiện, và job hỏng lâu thì trông như «chưa đo lần nào»**
  Người dùng thấy gì: Một nguồn đã rời họ kho vẫn có thể hiện thẻ cũ tới 8 ngày. Nếu bước đo hỏng liên tục thì sau 8 ngày màn hình báo như chưa từng đo, người vận hành không biết là đã hỏng.
  Căn cứ: Chỉ gây hiểu nhầm về độ mới của số liệu, không mất dữ liệu, và độ tươi đã có chỗ theo dõi khác; sửa nên mở việc riêng nếu cần.
  file: `app/src/lib/nguon-kho.ts`
  severity: low
  Đề xuất: known-limits

- **docThe nuốt lỗi JSON.parse của detail: thẻ vẫn mang trạng thái gốc nhưng mọi số về 0, không có dấu hiệu dữ liệu hỏng**
  Người dùng thấy gì: Nếu chi tiết của một dòng đo bị hỏng, thẻ vẫn có thể hiện Đạt với toàn số 0 mà không có dấu hiệu dữ liệu lỗi.
  Căn cứ: Chỉ xảy ra khi dòng đo bị ghi hỏng, hiếm vì do chính bước đo ghi; người dùng thấy số 0 bất thường và chạy lại bước đo là sửa được.
  file: `app/src/lib/nguon-kho.ts`
  severity: low
  Đề xuất: known-limits

- **GET /api/v1/ops/collections gọi docNguonKho không bọc lỗi: lỗi ở khối NK2 làm hỏng cả endpoint**
  Người dùng thấy gì: Nếu việc đọc số nguồn kho lỗi, cả dữ liệu trang Thu thập lấy qua API trả lỗi thay vì chỉ thiếu khối Nguồn kho.
  Căn cứ: Ca lỗi hiếm, tải lại là hết, ảnh hưởng chỉ người dùng gọi API vận hành.
  file: `app/src/lib/collections-api.ts`
  severity: low
  Đề xuất: known-limits

- **Assertion âm tính đứng một mình (hình dạng 4): phần «không chứa tên nguồn thật» của NK2-AC-8 không thể đỏ**
  Người dùng thấy gì: Phép kiểm tự động cho việc khối Nguồn kho không lộ tên nguồn thật hiện chưa có ca nào cấy tên thật vào, nên nếu sau này có lỗi lộ tên thì kiểm vẫn xanh. Sản phẩm hiện chưa bị chứng minh là lộ tên.
  Căn cứ: Không ảnh hưởng người dùng ngay, nhưng làm giảm độ tin của lời cam kết không lộ tên nguồn thật; bổ sung ca kiểm sau rẻ và không đổi sản phẩm.
  file: `app/tests/nguon-kho.test.tsx`
  severity: medium
  Đề xuất: known-limits

Cụm ngoài vùng phủ: cluster: n-a (không đo được — không eval nào khai paths, hoặc dưới ngưỡng cụm).
