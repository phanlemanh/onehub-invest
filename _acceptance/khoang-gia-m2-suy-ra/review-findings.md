## Trong hợp đồng

(không có finding nào map được vào AC)

## Ngoài hợp đồng — người quyết ở Gate 2

Các lỗi dưới đây nằm ngoài phạm vi đã duyệt ở Cổng Phạm vi và CHƯA qua bác bỏ đối kháng — người quyết, máy không sửa và không chấm thứ máy không được sửa.

- **«Mức giảm ở đầu đắt» in số thập phân bằng dấu chấm (14.1%), trái luật vi-VN phẩy thập phân. Lỗi thấy được trên khung bằng chứng E8-step8**
  Người dùng thấy gì: Trong khối «Vì sao giá tốt», mức giảm ở đầu đắt hiện «14.1%» bằng dấu chấm, trong khi cột danh sách viết «−9,1%» bằng dấu phẩy. Số vẫn đúng, chỉ là cách viết không thống nhất trên cùng một màn.
  Căn cứ: Chỉ lệch cách viết số, không sai giá trị và không mất dữ liệu; người xem vẫn hiểu đúng và sửa sau rất rẻ.
  file: `app/src/components/ops/deal-body.tsx`
  severity: low
  Đề xuất: known-limits

- **«Căn cùng tiêu chí»: số trên bảng tính có tin suy ra, còn danh sách trong sheet thì không (r1)**
  Người dùng thấy gì: Mở chi tiết một tin «Giá tốt · suy ra», tab «Căn cùng tiêu chí» có số đếm trên nhãn nhưng bên trong báo 0 căn hoặc thiếu căn. Người vận hành thấy hai con số lệch nhau.
  Căn cứ: Lỗi chỉ làm lệch số ở một tab phụ trên màn vận hành, không mất hay lộ dữ liệu, người dùng vẫn xem được căn ở chỗ khác; sửa nhỏ nhưng nên làm trong một hàng riêng.
  file: `app/src/lib/deals.ts`
  severity: medium
  Đề xuất: new-contract

- **Cột enum mới ly_do, kind của bảng 121 không có CHECK (r1)**
  Người dùng thấy gì: Bảng lưu khoảng giá chưa tự chặn được giá trị lạ ở hai cột phân loại. Hiện chỉ có bước chấm của hệ thống ghi vào nên người dùng chưa gặp ảnh hưởng nào.
  Căn cứ: Chưa có đường nào ghi giá trị sai và người dùng không thấy hậu quả; thêm ràng buộc sau này vẫn rẻ nên ghi lại là giới hạn đã biết.
  file: `db/migrations/121_offer_inferred_price_range.sql`
  severity: low
  Đề xuất: known-limits

- **«Căn cùng tiêu chí» của sheet bỏ tin «Giá tốt · suy ra», lệch với số đếm trên trang (r1)**
  Người dùng thấy gì: Badge của tab «Căn cùng tiêu chí» ghi N căn nhưng mở ra thì báo 0 căn với tin suy ra, hoặc thiếu các tin suy ra cùng phường. Người vận hành tưởng căn đã biến mất.
  Căn cứ: Gây hiểu nhầm trên màn vận hành nhưng không mất dữ liệu, tải lại không đổi được; gộp sửa cùng t1 trong một hàng riêng là gọn nhất.
  file: `app/src/lib/deals.ts`
  severity: medium
  Đề xuất: new-contract

- **lyDoRoi nói sai lý do khi tin «Giá tốt · suy ra» rời danh sách vì quá hạn hay vì giảm quá 50% (r1)**
  Người dùng thấy gì: Khi tin suy ra đã quá hạn hoặc giảm quá 50%, trang một căn báo «Thiếu giá hoặc diện tích» thay vì lý do thật. Người vận hành hiểu sai vì sao tin rời danh sách.
  Căn cứ: Chỉ sai câu giải thích ở trường hợp hiếm, số liệu và danh sách vẫn đúng; không gây mất dữ liệu nên ghi lại và sửa khi có dịp.
  file: `app/src/lib/deals-chi-tiet.ts`
  severity: low
  Đề xuất: known-limits

- **Hình dạng 4 (thông điệp không ghim): đột biến «nuốt mọi lỗi» của AC-7 đỏ bằng một assert vô danh, thông điệp không nêu mã lỗi (r1 · tệp đã đổi)**
  Người dùng thấy gì: Bài kiểm tra bắt lỗi nuốt sai báo đỏ bằng thông điệp chung chung, khó đọc hơn. Người dùng cuối không bị ảnh hưởng.
  Căn cứ: Chỉ làm thông báo của bài kiểm tra kém rõ, sản phẩm vẫn chạy đúng; sửa không đáng công.
  file: `app/tests/khoang-gia-m2-suy-ra.test.tsx`
  severity: low
  Đề xuất: wont-fix

## Chưa adversarial-verify (refuter chết)

Cụm ngoài vùng phủ: cluster: n-a (không đo được — không eval nào khai paths, hoặc dưới ngưỡng cụm).
