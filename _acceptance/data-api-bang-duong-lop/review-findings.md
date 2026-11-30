## Trong hợp đồng

- **routeLayer lấy route khớp CUỐI thay vì route thực chạy: đường mới chưa khai lớp nhưng trùng mẫu với một đường có tham số vẫn được phục vụ, tức là mở chứ không đóng**
  AC: AC-2
  file: `data-api/src/middleware/route-layer.ts:15`
  severity: high
  source: conventions
  detail: Middleware chọn `xuLy[xuLy.length - 1]`, tức handler khớp cuối cùng trong `c.req.matchedRoutes`. Hono chạy handler khớp ĐẦU TIÊN, còn matchedRoutes liệt kê mọi route khớp path theo thứ tự đăng ký. Đo trên hono của data-api: sub-app `/v1/properties` có `get('/new-thing')` (không khai lớp) đăng ký trước `get('/:upi')` (L0). Gọi `/v1/properties/new-thing` thì matchedRoutes là `['GET /v1/properties/new-thing', 'GET /v1/properties/:upi']`. Middleware tra được `:upi` → L0 → cho qua, và handler `new-thing` chạy, trả 200 'new'. Như vậy lời hứa trong data-api/CLAUDE.md và README («Thêm route mới mà quên thêm dòng → 503 ROUTE_LAYER_NOT_DECLARED») sai đúng ở ca thường gặp nhất: thêm đường tĩnh cạnh `/:upi`, `/:listingKey`, `/:id`. Cùng gốc lỗi đó, `dataLayer` gắn vào ngữ cảnh (để PB14 kiểm khoá theo lớp) là lớp của route không chạy. Hôm nay `/v1/properties/lookup` đã nhận lớp của `GET /v1/properties/:upi`; trùng L0 nên chưa lộ, nhưng sẽ lệch khi hai đường chồng nhau mang lớp khác nhau, ví dụ một đường tĩnh L1 hoặc L3 dưới `/v1/listings/` cạnh `/:listingKey` L2. Test AC-2 chỉ cấy `/v1/pb12-cay` và `/v1/pb12-cay-all/*`, hai đường không chồng với route đã khai nào, và probe pha.mjs không có ô nào cho ca này, nên cả bộ chấm không bắt được. Hướng sửa: lấy route xử lý ĐẦU TIÊN (`xuLy[0]`, khớp thứ tự compose của Hono), hoặc đóng khi bất kỳ route xử lý nào khớp mà chưa khai lớp. Thêm ca test cấy một đường tĩnh chưa khai lớp trước một đường có tham số đã khai lớp.
  rationale: AC-2 đòi mọi route không có trong bảng phải trả 503 và handler không chạy; ca đường tĩnh mới cạnh đường có tham số vẫn được phục vụ 200 nên cam kết đóng mặc định bị phá.

## Ngoài hợp đồng — người quyết ở Gate 2

Các lỗi dưới đây nằm ngoài phạm vi đã duyệt ở Cổng Phạm vi và CHƯA qua bác bỏ đối kháng — người quyết, máy không sửa và không chấm thứ máy không được sửa.

- **Cơ chế đóng mặc định rơi sang mở khi handler có arity >= 2 (ví dụ sub-app có onError): route được phục vụ không cần lớp, test AC-1 cũng không bắt**
  Người dùng thấy gì: Nếu sau này có người thêm đường mới theo một kiểu viết nhất định mà quên khai lớp dữ liệu, đường đó vẫn mở cho mọi khoá thay vì bị chặn. Hiện chưa có đường nào viết kiểu đó nên người dùng chưa bị ảnh hưởng.
  Căn cứ: Chưa có đường nào dính nên chưa lộ dữ liệu cho ai; chỉ thành rủi ro khi có đường mới viết theo kiểu đó, và ghi thành hạn chế đã biết là đủ cho tới khi có người thêm đường như vậy.
  file: `data-api/src/middleware/route-layer.ts`
  severity: medium
  Đề xuất: known-limits

- **Hình dạng 5 (tuyên ma trận toàn phần nhưng bộ đếm không đếm assert): `so` đếm vòng lặp trên hằng MONG nên không bao giờ đỏ**
  Người dùng thấy gì: Một phép kiểm trong bộ test không thật sự đếm được thứ nó tuyên bố, nhưng các phép kiểm khác vẫn bắt được lỗi. Người dùng API không bị ảnh hưởng.
  Căn cứ: Chỉ là độ chặt của bộ kiểm, không đổi hành vi với người dùng và các phép kiểm khác đã che đúng lỗi này; để lại ghi chú là đủ.
  file: `data-api/test/bang-duong-lop.test.ts`
  severity: low
  Đề xuất: known-limits

- **Hình dạng 4 (assert âm tính đứng một mình): soát «app.ts gán lớp viết tay» trong AC-3 không có ô đối chứng dương nào**
  Người dùng thấy gì: Phép kiểm cấm gán lớp dữ liệu bằng tay trong tệp chính chưa từng được thử cho thấy nó biết báo đỏ. Hiện không có đường nào gán tay nên người dùng chưa bị ảnh hưởng.
  Căn cứ: Hiện không có chuỗi lớp viết tay nào trong tệp chính nên không có hại thực tế; rủi ro chỉ là phép kiểm có thể lỏng hơn mô tả, và bổ sung sau rẻ.
  file: `data-api/test/bang-duong-lop.test.ts`
  severity: low
  Đề xuất: known-limits

Cụm ngoài vùng phủ: cluster: n-a (không đo được — không eval nào khai paths, hoặc dưới ngưỡng cụm).
