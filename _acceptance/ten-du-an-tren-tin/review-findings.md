# Review findings: ten-du-an-tren-tin (round 2)

## Trong hợp đồng

Không có finding nào.

## Ngoài hợp đồng — người quyết ở Gate 2

Các lỗi dưới đây nằm ngoài phạm vi đã duyệt ở Cổng Phạm vi và CHƯA qua bác bỏ đối kháng — người quyết, máy không sửa và không chấm thứ máy không được sửa.

- **Hình dạng 4 (âm tính một mình): ca đột biến VT0-AC-2 vẫn qua khi không tìm thấy dòng vị trí**
  Người dùng thấy gì: Người dùng vẫn thấy dòng vị trí đúng trên thẻ tin. Chỉ là một phép thử tự kiểm có thể báo «bắt được lỗi» trong khi thật ra nó không đọc được dòng vị trí, nên có thể bỏ sót một lỗi hiển thị sau này.
  Căn cứ: Không ảnh hưởng gì tới màn hình hay dữ liệu của người dùng hiện nay, chỉ làm lưới an toàn kiểm thử lỏng hơn, và sửa lúc nào cũng rẻ.
  file: `app/tests/ten-du-an-tren-tin.test.tsx`
  severity: medium
  Đề xuất: known-limits

- **Hình dạng 5 — E2 tuyên ma trận toàn phần nhưng test chỉ có vài ca rời (r1 · tệp đã đổi)**
  Người dùng thấy gì: Bộ kiểm tự động chưa thử hết các tổ hợp thẻ tin (ví dụ tin ở tỉnh có dự án hoặc có đường). Nếu một tổ hợp chưa thử hiện sai dòng vị trí thì chưa có gì báo trước.
  Căn cứ: Chưa thấy tổ hợp nào hiện sai, chỉ là chưa được kiểm; nếu sai thì chỉ lệch chữ trên thẻ, không mất dữ liệu, và bổ sung ca kiểm sau này rẻ.
  file: `app/tests/ten-du-an-tren-tin.test.tsx`
  severity: high
  Đề xuất: known-limits

- **Hình dạng 4 — đối chứng đỏ của E8 không đi qua phép so loader với câu đếm (r1)**
  Người dùng thấy gì: Phép đo số tin trên bản chép dữ liệu hiện xanh, nhưng chưa có bằng chứng rằng nó sẽ báo đỏ nếu phần đọc dữ liệu thật bị lệch. Con số xanh có thể tin kém hơn vẻ ngoài.
  Căn cứ: Không làm người dùng thấy sai gì ngay, chỉ giảm độ tin của bằng chứng; người dùng không bị mất dữ liệu và việc đo lại trên cloud sau triển khai vẫn là lớp kiểm thứ hai.
  file: `_acceptance/ten-du-an-tren-tin/probes/do-may-thu.mts`
  severity: high
  Đề xuất: known-limits

- **Hình dạng 4 — quét «Block» trên HTML trang Bán, deal=1 là âm tính một mình (r1 · tệp đã đổi)**
  Người dùng thấy gì: Kiểm tra chữ «Block» không còn trên trang danh sách có thể vẫn xanh cả khi trang trống hay lỗi. Trang Cho thuê cũng chưa được quét.
  Căn cứ: Nếu chữ cũ còn sót thì chỉ là sai nhãn nhìn thấy, người dùng không mất dữ liệu; rủi ro thấp và phép quét mã nguồn song song vẫn bắt phần lớn.
  file: `app/tests/ten-du-an-tren-tin.test.tsx`
  severity: medium
  Đề xuất: known-limits

- **Hình dạng 4 — quét mã nguồn tìm chuỗi «Block» không có đối chứng dương (r1 · tệp đã đổi)**
  Người dùng thấy gì: Phép quét tìm nhãn «Block» còn sót trong giao diện chưa được chứng minh là bắt được đúng dạng nhãn cũ, nên xanh chưa chắc là sạch.
  Căn cứ: Hậu quả tối đa là một nhãn cũ lọt ra màn, người dùng chỉ thấy chữ lạ, không mất dữ liệu, sửa sau rẻ.
  file: `app/tests/ten-du-an-tren-tin.test.tsx`
  severity: medium
  Đề xuất: known-limits

- **Hình dạng 4 — đối chứng đỏ tự ghim thông điệp do chính nó viết (r1 · tệp đã đổi)**
  Người dùng thấy gì: Bộ kiểm có thể không thật sự nêu mã tin khi báo lỗi, vì ca chứng minh điều đó tự viết sẵn thông điệp. Người dùng cuối không thấy ảnh hưởng gì.
  Căn cứ: Chỉ ảnh hưởng người bảo trì khi đọc thông báo lỗi của test, không chạm người dùng hay dữ liệu, chi phí sửa vượt xa hậu quả.
  file: `app/tests/ten-du-an-tren-tin.test.tsx`
  severity: medium
  Đề xuất: wont-fix

- **Hình dạng 4 — E6 kiểm không có tên nguồn chỉ bằng phép âm tính một mình, và thiếu nguồn thử đã hứa (r1 · tệp đã đổi)**
  Người dùng thấy gì: Việc kiểm trang không để lộ tên nguồn mới chỉ nhìn mã dạng S0x, chưa thử với tên nguồn thật. Nếu một tên nguồn thật lọt ra trang thì bộ kiểm có thể không bắt được.
  Căn cứ: Tên nguồn thật là thông tin nhạy cảm nên rủi ro lộ có thật, nhưng chưa thấy dấu hiệu đang lộ và hàng này không thêm trường mới từ nguồn; người dùng không tự gỡ được nếu đã lộ.
  file: `app/tests/ten-du-an-tren-tin.test.tsx`
  severity: medium
  Đề xuất: known-limits

- **Hình dạng 4 — đối chứng nhân dòng ở AC-6 ghim lỗi PG thay vì mã tin như đã hứa (r1 · tệp đã đổi)**
  Người dùng thấy gì: Khi một ca kiểm tự động đỏ vì nhân dòng, thông báo lỗi không nêu mã tin cụ thể. Người dùng cuối không thấy gì.
  Căn cứ: Chỉ làm việc đọc lỗi của người bảo trì kém tiện, không ảnh hưởng người dùng hay dữ liệu, sửa không đáng công.
  file: `app/tests/ten-du-an-tren-tin.test.tsx`
  severity: low
  Đề xuất: wont-fix

## Chưa adversarial-verify (refuter chết)

Cụm ngoài vùng phủ: cluster: n-a (không đo được — không eval nào khai paths, hoặc dưới ngưỡng cụm).
