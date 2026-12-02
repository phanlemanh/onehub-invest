## Trong hợp đồng

- **Hình dạng 2 (fixture viết tay đúng khuôn bên đọc): probe E9 tự dựng đối tượng tin thay vì đọc qua loader thật, nên phép so «lệch 0» là so hai bản chép của cùng một câu SQL**
  file: `_acceptance/hien-toa-phan-khu-nguyen-van/probes/do-may-thu.mts:66`
  severity: high
  AC: AC-9
  source: measurement
  detail: Dòng 54-67 tự viết câu SELECT (LEFT JOIN offer_registry_link/registry_buildings/asset_nodes, GAN = ['toa','truc','can','phan_khu']) rồi dựng tay đối tượng `{block, blockPost, subzonePost, registry:{linked, block, subzone}}` đúng khuôn mà `toaPhanKhuRows` đọc. Probe không gọi `getPublicOffer` hay bất kỳ hàm nào của app/src/lib/offers-public.ts, nên bước dò cột, cách loader suy `registry.linked` và phép nối Danh bạ của loader đều không được đo. Trong khi đó evals.yaml E9 ghi «số qua offerFacts trên dòng loader thật». Câu đếm «độc lập» probes/dem.sql dùng đúng các phép nối ấy và đúng danh sách muc ấy (dòng 7, 11, 14-16), nên `lech === 0` (dòng 84, 110) thực chất là so hai bản chép của cùng một luật viết tay. Loader mà lệch khỏi luật này thì phép đo vẫn xanh.
  rationale: AC-9 đòi đếm qua loader và offerFacts thật, so với câu đếm độc lập; probe tự dựng đối tượng tin nên không đo đúng điều AC nêu.

## Ngoài hợp đồng — người quyết ở Gate 2

Các lỗi dưới đây nằm ngoài phạm vi đã duyệt ở Cổng Phạm vi và CHƯA qua bác bỏ đối kháng — người quyết, máy không sửa và không chấm thứ máy không được sửa.

- **Hàm xoá cột trong lib runtime che từ khoá DROP bằng nối chuỗi và không có rào lược đồ thử**
  Người dùng thấy gì: Một hàm phụ trợ có thể xoá hai cột thật của bảng tin nếu bị gọi nhầm vào lược đồ chính. Người dùng cổng không thấy gì cho tới khi có người gọi sai.
  Căn cứ: Rủi ro chỉ xảy ra khi có người gọi nhầm, nhưng nếu xảy ra thì mất cột dữ liệu thật và khó lùi; sửa sau không đắt.
  file: `pipeline/lib/nap-070.mjs`
  severity: medium
  Đề xuất: known-limits

- **Tin đã gắn nút nhưng Danh bạ không có tên toà mất luôn dòng toà VT0 (block_raw), không rơi về giá trị dự phòng**
  Người dùng thấy gì: Một số tin đã gắn vào Danh bạ nhưng Danh bạ chưa có tên toà sẽ mất dòng Toà mà trước đây vẫn hiện theo tin đăng. Nhà đầu tư thấy thông tin ít đi mà không có lời giải thích.
  Căn cứ: Mất thông tin đang hiển thị ở một phần tin, không lộ dữ liệu; tải lại không khôi phục được nhưng sửa sau không đắt và nên có quyết định riêng về thứ tự dự phòng.
  file: `app/src/components/listing/offer-body.tsx`
  severity: medium
  Đề xuất: new-contract

- **Hình dạng 4 (đối chứng không ghim): đối chứng đỏ của probe E9 không tách riêng điều kiện «giá trị nằm trong câu trích»**
  Người dùng thấy gì: Phép kiểm số liệu trên dữ liệu máy thu có thể vẫn báo xanh dù luật lọc câu trích bị nới lỏng. Người dùng cổng không bị ảnh hưởng trực tiếp, chỉ là độ tin của bằng chứng thấp hơn.
  Căn cứ: Chỉ làm yếu bằng chứng kiểm thử, không đổi gì người dùng thấy; có thể bổ sung lại sau khi cần.
  file: `_acceptance/hien-toa-phan-khu-nguyen-van/probes/do-may-thu.mts`
  severity: medium
  Đề xuất: known-limits

- **Hình dạng 3 (đo «có mặt» thay vì đo quan hệ): mẫu 20 giá trị mỗi cột lấy bool_or trên mọi bản đọc và mọi lần thu, không đo trên chính bản đọc mà bước điền đã dùng**
  Người dùng thấy gì: Phép kiểm mẫu có thể xác nhận nhầm một giá trị là đúng nguồn khi chỉ một bản đọc cũ khớp. Nhà đầu tư vẫn có thể gặp hiếm một tên toà không khớp bài mới nhất.
  Căn cứ: Khả năng sai lệch thấp, chỉ ở mẫu kiểm của máy thu, và sửa chặt hơn sau rất rẻ.
  file: `_acceptance/hien-toa-phan-khu-nguyen-van/probes/do-may-thu.mts`
  severity: medium
  Đề xuất: known-limits

- **Hình dạng 6 (đo nhầm đích, dạng DB): test app mặc định trỏ DB chung :5433/oneinvest và áp migration 159 lên đó**
  Người dùng thấy gì: Nếu ai chạy bộ kiểm thử trực tiếp không qua đường chuẩn, nó có thể đụng vào cơ sở dữ liệu chung của máy. Người dùng cổng không bị ảnh hưởng.
  Căn cứ: Chỉ xảy ra khi chạy sai cách trên máy thu và test tạo lược đồ riêng nên thiệt hại thấp; dễ khắc phục.
  file: `app/tests/hien-toa-phan-khu-nguyen-van.test.tsx`
  severity: low
  Đề xuất: known-limits

- **Hình dạng 4 (đối chứng rỗng): «đối chứng đỏ» của AC-4 và AC-7 chỉ đo câu SQL nguyên văn, không đụng tới mã đang được kiểm**
  Người dùng thấy gì: Hai phép kiểm đối chứng không chứng minh được rằng bộ che tên nguồn và bước dò cột sẽ báo đỏ khi bị gỡ. Người dùng cổng không thấy khác biệt.
  Căn cứ: Chỉ giảm độ tin của bằng chứng; các kiểm chính vẫn có, và bổ sung đối chứng thật sau không đắt.
  file: `pipeline/sync-cloud-nguyen-van.test.mjs`
  severity: low
  Đề xuất: known-limits

Cụm ngoài vùng phủ: cluster: n-a (không đo được — không eval nào khai paths, hoặc dưới ngưỡng cụm).
