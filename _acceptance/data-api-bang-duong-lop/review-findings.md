# Review findings: data-api-bang-duong-lop (round 3)

## Trong hợp đồng

Không có finding.

## Ngoài hợp đồng — người quyết ở Gate 2

Các lỗi dưới đây nằm ngoài phạm vi đã duyệt ở Cổng Phạm vi và CHƯA qua bác bỏ đối kháng — người quyết, máy không sửa và không chấm thứ máy không được sửa.

- **routeLayer tách handler bằng `handler.length < 2` nên mở cửa cho route của sub-app có onError riêng; lời hứa «quên khai lớp thì 503» trong README và CLAUDE.md không đúng mọi lúc**
  Người dùng thấy gì: Nếu sau này có người thêm một nhóm đường có xử lý lỗi riêng mà quên khai lớp dữ liệu, đường đó vẫn mở cho mọi khoá thay vì bị đóng. Hiện chưa đường nào viết kiểu này nên chưa ai bị lộ.
  Căn cứ: Hôm nay không có đường nào dính nên khách không bị ảnh hưởng; chỉ là rủi ro cho người thêm đường sau này, và ghi rõ giới hạn vào tài liệu là đủ cho tới khi có đường kiểu đó.
  file: `data-api/src/middleware/route-layer.ts`
  severity: medium
  Đề xuất: known-limits

- **Thông điệp 503 công khai ghi đường dẫn `data-api/src/...`, đường này không có trong repo public**
  Người dùng thấy gì: Khi một đường bị đóng, thông báo lỗi khách API nhận được chỉ tới một vị trí tệp không tồn tại ở bản công khai, và để lộ cách tổ chức thư mục nội bộ. Khách không mất dữ liệu, chỉ bị chỉ dẫn sai.
  Căn cứ: Hậu quả nhẹ: chỉ là một dòng chữ gây bối rối và lộ chút cấu trúc nội bộ, không mất hay lộ dữ liệu; sửa sau rẻ nhưng không cấp bách.
  file: `data-api/src/contract/route-layers.ts`
  severity: low
  Đề xuất: known-limits

- **routeLayer bỏ qua route mà không báo khi handler có arity >= 2 (sub-app có onError hoặc handler viết (c, next)): route chưa khai lớp vẫn được phục vụ, test AC-1 cũng không thấy**
  Người dùng thấy gì: Một đường viết theo kiểu đặc biệt mà chưa khai lớp dữ liệu vẫn được phục vụ bình thường, không có cảnh báo nào, nên tài liệu nói «quên khai thì đóng» chưa đúng trong ca này. Hôm nay chưa đường nào như vậy.
  Căn cứ: Chưa đường nào lộ nên người dùng hiện không bị ảnh hưởng; cần ghi giới hạn vào tài liệu công khai để người thêm đường sau không tin sai.
  file: `data-api/src/middleware/route-layer.ts`
  severity: medium
  Đề xuất: known-limits

- **Hình dạng 5: ca «quét toàn bảng đường» tuyên phủ cả lớp nhưng trên app thật không thể đỏ riêng, và bộ dò bỏ sót một kiểu chồng**
  Người dùng thấy gì: Bộ kiểm tra tự động chưa đảm bảo bắt hết mọi cặp đường dẫn chồng nhau, nên một kiểu chồng hiếm có thể lọt qua mà không báo đỏ. Người dùng cuối không thấy gì thay đổi.
  Căn cứ: Chỉ là khoảng hở của bộ kiểm tra, không ảnh hưởng người dùng hay dữ liệu hiện tại; bổ sung sau khi có thêm đường mới là đủ.
  file: `data-api/test/bang-duong-lop.test.ts`
  severity: low
  Đề xuất: known-limits

## Chưa adversarial-verify (refuter chết)

Cụm ngoài vùng phủ: cluster: n-a (không đo được — không eval nào khai paths, hoặc dưới ngưỡng cụm).
