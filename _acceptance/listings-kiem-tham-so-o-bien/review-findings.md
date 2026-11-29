## Trong hợp đồng

- **Hình dạng 3 (assert trên giá trị thay cho QUAN HỆ): ô kẹp minBelowMedianPct=-5 so hai trang đã cắt LIMIT 50, nên không đỏ khi bỏ kẹp**
  AC: AC-2
  file: `data-api/test/listings-tham-so.test.ts:88`
  severity: medium
  source: measurement
  detail: Lời hứa của AC-2 (Hỏi-2, giữ kẹp) là một quan hệ: -5 cho ra đúng tập của 0. Ca test lại so `JSON.stringify(khoa(r.than)) !== JSON.stringify(khoa(so2.than))` trên trang mặc định limit=50 (gọi `goi(`${q}&minBelowMedianPct=${kep}`)` không truyền limit). Đường giá tốt xếp `ORDER BY h.duoi_trung_vi_pct DESC, t.k` (listings.ts ~dòng 276–279). Nếu bỏ kẹp dưới, -5 chỉ thêm các tin có pct trong [-5, 0), và các tin này nằm CUỐI thứ tự giảm dần. Khi tập của 0 ở ngữ cảnh khong-bed (kind=sale trên bản chép máy thu) có từ 50 tin trở lên, 50 khoá đầu của hai lời gọi trùng nhau, nên ô -5 vẫn xanh. Phép so chỉ chạm cửa sổ đầu, không chạm quan hệ tập. pha.mjs cũng không có ô bỏ kẹp nào chứng minh ô này đỏ được. Ô 60 với 50 thì phân biệt được, vì điều kiện `<= 50` / `BETWEEN 60 AND 50` cho tập rỗng.
  rationale: AC-2 hứa «-5 cùng tập listingKey với 0», nhưng phép so chỉ chạm trang đầu 50 tin nên không chứng minh được lời hứa đó.

## Ngoài hợp đồng — người quyết ở Gate 2

Các lỗi dưới đây nằm ngoài phạm vi đã duyệt ở Cổng Phạm vi và CHƯA qua bác bỏ đối kháng — người quyết, máy không sửa và không chấm thứ máy không được sửa.

- **openapi của /v1/listings không khai mã 400 BAD_REQUEST mới thêm cho bedroomsTotal, limit, offset**
  Người dùng thấy gì: Tài liệu mô tả API chưa nói rằng tham số sai sẽ trả lỗi 400. Người tích hợp vẫn gọi được và nhận thông báo lỗi rõ ràng, nhưng phải đoán mã lỗi này vì tài liệu không ghi.
  Căn cứ: Hậu quả nhẹ, chỉ là tài liệu thiếu một dòng, không mất hay lộ dữ liệu. Lỗ này đã có sẵn từ trước cho các tham số khác và sửa sau cũng không đắt.
  file: `data-api/src/app.ts`
  severity: low
  Đề xuất: known-limits

- **Hình dạng 1 (đo chỉ dẫn thay vì đầu ra): AC-3 chỉ đọc meta.limit/meta.offset do route nhắc lại, không đo trang trả về**
  Người dùng thấy gì: Bộ kiểm thử chỉ xác nhận số trang và vị trí bắt đầu mà API báo lại, chưa đếm số tin thật sự trả về. Nếu sau này có lỗi làm trang trả sai số tin trong khi ô báo vẫn đúng, bộ kiểm thử sẽ không phát hiện.
  Căn cứ: Hậu quả nhẹ và chỉ xảy ra khi có lỗi khác chen vào sau này, hiện không ai thấy gì sai. Người dùng không mất dữ liệu, và có thể bổ sung phép đo sau với chi phí thấp.
  file: `data-api/test/listings-tham-so.test.ts`
  severity: low
  Đề xuất: known-limits

Cụm ngoài vùng phủ: cluster: n-a (không đo được — không eval nào khai paths, hoặc dưới ngưỡng cụm).
