## Trong hợp đồng

- **Hợp đồng và evals ghi /openapi.json có 13 path, nhưng mã, test và probe đều đếm 12**
  AC: AC-3
  file: `_acceptance/data-api-bang-duong-lop/evals.yaml:23`
  severity: low
  source: bugs
  detail: Ba chỗ ghi 13: E3 expected ghi «mọi path của /openapi.json (13)», E4 ghi «bo-in … đủ 13 path», và contract.md dòng 40 và 50 ghi «13 hôm nay» / «ở đủ 13 path». Bảng phủ ca ở design.md dòng 73 cũng ghi 13. Tài liệu thật chỉ có 12 path (health, markets, markets/{id}, submarkets, listings, listings/{listingKey}, price-stats, coverage, properties, lookup, {universalPropertyId}, units/{unitKey}). Test assert `paths.length === 12` và pha.mjs đếm `dem.n: 12`. Tiêu chí ghim trong hồ sơ vì thế mâu thuẫn với thước: người chấm đối chiếu bằng chứng với expected sẽ thấy lệch, hoặc nếu sửa test cho khớp hợp đồng (13) thì test đỏ. Cần thống nhất một con số trước Cổng Bằng chứng.

- **Hình dạng 4 (không ghim thông điệp): thân 503 so với hằng số rút từ chính mã đang kiểm**
  AC: AC-2
  file: `data-api/test/bang-duong-lop.test.ts:121`
  severity: medium
  source: measurement
  detail: Contract AC-2 và eval E2 hứa thân trả về là `{"error":{"code":"ROUTE_LAYER_NOT_DECLARED","message":<chuỗi ghim>}}` với message ghim. Nhưng assert ở dòng 121 là `than !== JSON.stringify({ error: ROUTE_LAYER_NOT_DECLARED })`, còn `ROUTE_LAYER_NOT_DECLARED` được import từ `../src/contract/route-layers.js`, tức chính mã đang kiểm. Phép so vì thế luôn tự khớp: đổi `message` thành bất kỳ chuỗi nào (kể cả chuỗi rỗng hay chuỗi có nêu đường) thì test vẫn xanh. pha.mjs cũng không có ô nào đổi message, nên chiều đỏ của lời hứa này chưa từng được đo. Code `UNAUTHORIZED` của ca 401 cũng không được ghim: dòng 131 chỉ so `r.status !== 401`, không đọc thân, trong khi contract ghi «trả 401 `UNAUTHORIZED`». Muốn ghim thật thì chuỗi mong đợi phải viết trước ngay trong test, như cách bảng MONG làm cho lớp.

- **Hình dạng 5 (ma trận viết trước lệch số phần tử): contract và evals ghi 13 path, test và probe ghim 12**
  AC: AC-3
  file: `_acceptance/data-api-bang-duong-lop/evals.yaml:24`
  severity: medium
  source: measurement
  detail: Contract AC-3 viết «số path soát = số path của tài liệu (13 hôm nay)», AC-4 viết «bo-in: … ở đủ 13 path». Eval E3 cũng ghi «mọi path của /openapi.json (13)», E4 ghi «đủ 13 path». Trong khi đó test dòng 164 assert `paths.length === 12`, mảng PATHS của probes/pha.mjs liệt kê 12 path và đặt `dem: { n: 12 }`; ghi chú đầu pha.mjs cũng ghi «đủ 12 path». Đếm trong `ganLop({...})` của src/app.ts thì có đúng 12 path, vì `/v1/markets/{id}/insights` không nằm trong tài liệu. Như vậy ma trận viết trước của hợp đồng có số phần tử khác với số assert thật. Đầu ra test và probe sẽ không bao giờ khớp «13» mà expected của E3/E4 đòi, nên người chấm đối chiếu evidence với eval sẽ thấy lệch. Hoặc hợp đồng đếm sai, hoặc thước thiếu một ô; cần chốt một con số chung cho contract, evals, test và pha.mjs.

## Ngoài hợp đồng — người quyết ở Gate 2

Các lỗi dưới đây nằm ngoài phạm vi đã duyệt ở Cổng Phạm vi và CHƯA qua bác bỏ đối kháng — người quyết, máy không sửa và không chấm thứ máy không được sửa.

- **routeLayer lấy route xử lý CUỐI trong matchedRoutes, trong khi Hono trả lời bằng handler ĐẦU: một đường chưa khai vẫn chạy (lỗi mở), và dataLayer có thể bị gán sai lớp**
  Người dùng thấy gì: Hôm nay chưa ai bị ảnh hưởng vì các đường đang có đều cùng một lớp. Nhưng khi thêm một đường mới đặt cạnh đường có tham số, đường đó có thể chạy mà chưa khai lớp, hoặc bị tính sai lớp, nên sau này khách có thể xem được dữ liệu ngoài lớp họ được cấp.
  Căn cứ: Chưa gây hại thật nhưng là lỗ hổng mở đúng lúc bắt đầu cấp quyền theo lớp, và sửa trước khi có thêm đường mới thì rẻ hơn nhiều so với lúc đã cấp khoá cho khách.
  file: `data-api/src/middleware/route-layer.ts`
  severity: high
  Đề xuất: new-contract

- **Dùng c.req.matchedRoutes, API Hono đã đánh dấu @deprecated**
  Người dùng thấy gì: Cơ chế đóng đường chưa khai lớp dựa vào một tính năng của thư viện đã bị báo sẽ gỡ. Nếu sau này nâng thư viện, tính năng này có thể hỏng và API đổi hành vi.
  Căn cứ: Chỉ rủi ro khi nâng phiên bản thư viện, lúc đó bộ kiểm sẽ báo đỏ và người sửa thấy ngay nên ghi lại là đủ.
  file: `data-api/src/middleware/route-layer.ts`
  severity: low
  Đề xuất: known-limits

- **/openapi.json đổi hình (thêm x-data-layer, x-data-layers) nhưng docs/api/openapi.yaml không được cập nhật cùng lúc**
  Người dùng thấy gì: Tài liệu API viết tay sẽ không nhắc đến thông tin lớp dữ liệu mới, nên đối tác đọc tài liệu này không thấy lớp của từng đường dù API trả về đã có.
  Căn cứ: Chỉ là tài liệu chưa theo kịp, không mất hay lộ dữ liệu, và đồng bộ sau bất cứ lúc nào cũng được.
  file: `data-api/src/app.ts`
  severity: low
  Đề xuất: known-limits

- **routeLayer lấy route xử lý CUỐI trong matchedRoutes, trong khi Hono chạy handler ĐẦU: chốt đóng mặc định có thể mở, và dataLayer có thể bị gán sai**
  Người dùng thấy gì: Một đường mới chưa khai lớp có thể vẫn trả dữ liệu thay vì bị chặn, hoặc một đường hợp lệ có thể bị chặn nhầm, khi nó đứng cạnh đường có tham số.
  Căn cứ: Hôm nay chưa lộ vì chưa có đường nào rơi vào ca này, nhưng hứa hẹn đóng mặc định sẽ sai đúng lúc thêm đường mới, nên nên sửa sớm bằng một việc riêng.
  file: `data-api/src/middleware/route-layer.ts`
  severity: medium
  Đề xuất: new-contract

Cụm ngoài vùng phủ: cluster: n-a (không đo được — không eval nào khai paths, hoặc dưới ngưỡng cụm).
