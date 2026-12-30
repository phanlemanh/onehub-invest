# Review findings: danh-tinh-rieng-tro-ly-gan-nhan (round 1)

## Trong hợp đồng

- **Hình dạng 4 (assertion âm tính một mình): ca GET zalo-media nhận 404 là «từ chối», nhưng khoá ảnh thử không tồn tại nên được vào cửa cũng ra 404** — `app/tests/danh-tinh-tro-ly.test.tsx:215` · medium · AC: AC-2
  Dòng 215 đặt `TU_CHOI = { "GET zalo-media": [404] }`, dòng 239 coi 404 là bị từ chối. Thân mẫu ở dòng 203 là `query: "media=nb6"`, và ca này không hề gieo dòng `media` nào có khoá đó. Trong app/src/lib/ops/zalo-media.ts, `serveMediaKey` trả `notFound()` (404) khi khoá sai khuôn hoặc không có dòng. Vì vậy người gọi đủ vai Vận hành cũng nhận 404 với đúng lời gọi này. Nếu route lỡ nhận khoá trợ lý, mã trả về vẫn là 404 và phép đo vẫn xanh. Không có đối chứng dương: khối đối chứng ở dòng 274 chỉ gọi ba cửa POST, không gọi zalo-media bằng phiên ops với một ảnh có thật để thấy mã khác 404. Kết quả là cặp duy nhất được miễn 401/403 cũng là cặp không đo được gì, trong khi AC-2 hứa mọi route đọc của Ops từ chối khoá.

## Ngoài hợp đồng — người quyết ở Gate 2

Các lỗi dưới đây nằm ngoài phạm vi đã duyệt ở Cổng Phạm vi và CHƯA qua bác bỏ đối kháng — người quyết, máy không sửa và không chấm thứ máy không được sửa.

- **Cửa nộp ép kiểu `lo as LoVao` mà không kiểm kiểu của từng ô: giá trị sai kiểu làm route ném 500 thay vì 400**
  Người dùng thấy gì: Khi trợ lý nộp một lô có ô ghi sai kiểu (ví dụ số ở chỗ cần chữ), hệ thống báo lỗi chung của máy chủ thay vì nói rõ thẻ nào sai. Lô không được ghi.
  Căn cứ: Không mất hay lộ dữ liệu, chỉ khó biết sai ở đâu; sửa lô rồi nộp lại được, và trợ lý hiện chưa nộp được lô thật nào.
  file: `app/src/app/api/v1/ops/labels/batches/route.ts`
  severity: low
  Đề xuất: known-limits

- **Chú thích NB6 chen giữa chú thích NB2 và dòng khai của NB2 trong bảng kiểm kê route**
  Người dùng thấy gì: Người dùng không gặp gì. Chỉ người đọc bộ kiểm có thể hiểu nhầm ghi chú nào mô tả cửa nào.
  Căn cứ: Hậu quả không đáng kể, không chạm dữ liệu hay hành vi, không đáng mở thêm một lượt sửa và chấm lại.
  file: `app/tests/viewer-the-duyet.test.tsx`
  severity: low
  Đề xuất: wont-fix

- **Khối lùi LUI thoát 0 và xoá tệp khoá kể cả khi thu hồi khoá thất bại**
  Người dùng thấy gì: Nếu lúc lùi mà không nối được kho dữ liệu, bước lùi vẫn báo xong và xoá tệp khoá, trong khi khoá vẫn còn hiệu lực trong kho. Người vận hành có thể tưởng đã thu hồi.
  Căn cứ: Rủi ro hẹp vì bản khoá dùng được cũng bị xoá cùng lúc; kiểm lại số khoá còn hiệu lực rồi thu hồi lần nữa là gỡ được.
  file: `_acceptance/danh-tinh-rieng-tro-ly-gan-nhan/ap-may-thu.md`
  severity: low
  Đề xuất: known-limits

- **Hình dạng 5 (tuyên quét lớp, chỉ có điểm-case): «0 dòng assert đổi» chỉ so các dòng chứa chữ assert, bỏ sót kỳ vọng nằm ở dòng nối**
  Người dùng thấy gì: Người dùng không gặp gì ngay. Phép kiểm rằng các ca đo cũ không bị nới có thể bỏ lọt một kỳ vọng bị sửa.
  Căn cứ: Không chạm dữ liệu người dùng; chỉ làm yếu một lớp canh, người duyệt có thể đối chiếu phần thay đổi của bộ kiểm, và siết lại sau không tốn nhiều.
  file: `_acceptance/danh-tinh-rieng-tro-ly-gan-nhan/rang/giu-nguyen.mjs`
  severity: medium
  Đề xuất: known-limits

- **Hình dạng 4 (assertion âm tính một mình): «nhãn cũ còn nguyên» của kiem-ap được chứng trên bảng eval_labels rỗng, nhánh LỆCH chưa từng được chạy đỏ**
  Người dùng thấy gì: Phép kiểm sau khi áp trên máy thu nói nhãn cũ còn nguyên, nhưng chưa được thử xem nó có báo động khi nhãn cũ thật sự bị đổi.
  Căn cứ: Hàng này không thêm thay đổi cấu trúc kho và bước áp được khai là không thêm nhãn nào, nên khả năng hỏng nhãn thấp; bổ sung ca thử sau khá rẻ.
  file: `_acceptance/danh-tinh-rieng-tro-ly-gan-nhan/rang/ho-so-ap.mjs`
  severity: low
  Đề xuất: known-limits

- **Hình dạng 4 (assertion âm tính một mình): «không chạm tới openclaw» chỉ kiểm tệp dấu vết vắng mặt, không có đối chứng openclaw giả ghi được dấu**
  Người dùng thấy gì: Người dùng không gặp gì. Phép kiểm rằng khoá trợ lý không chạm tới công cụ Zalo có thể vẫn báo đạt ngay cả khi nó không còn quan sát đúng chỗ.
  Căn cứ: Việc từ chối ở cửa vẫn được đo riêng, nên đây chỉ là lớp canh phụ chưa được chứng; thêm đối chứng sau không tốn nhiều.
  file: `app/tests/danh-tinh-tro-ly.test.tsx`
  severity: low
  Đề xuất: known-limits

Cụm ngoài vùng phủ: cluster: n-a (không đo được — không eval nào khai paths, hoặc dưới ngưỡng cụm).
