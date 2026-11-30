# Review findings: anh-tin-qua-api-kho-rieng (round 2)

## Trong hợp đồng

(không có finding nào map được vào AC)

## Ngoài hợp đồng — người quyết ở Gate 2

Các lỗi dưới đây nằm ngoài phạm vi đã duyệt ở Cổng Phạm vi và CHƯA qua bác bỏ đối kháng — người quyết, máy không sửa và không chấm thứ máy không được sửa.

- **media trả cả ảnh tin S03, trái luật của data-api «không trả ảnh của bài S03»; data-api không tự chặn**
  Người dùng thấy gì: Khi kho ảnh riêng được bật, ảnh của tin lấy từ nhóm cộng đồng có thể hiện ra qua API công khai nếu bên nạp ảnh đưa chúng vào. Hiện chưa bật nên chưa ai thấy.
  Căn cứ: Chưa có ảnh nào lộ vì kho chưa bật và bật thật cần lời riêng của Mạnh; việc chọn ảnh nào công khai nằm ở hàng nạp ảnh, sửa sau cũng rẻ.
  file: `data-api/src/routes/listings.ts`
  severity: medium
  Đề xuất: known-limits

- **README công khai của data-api vẫn ghi media «always null for now» dù hình dạng response đã đổi**
  Người dùng thấy gì: Tài liệu công khai của API vẫn nói trường ảnh luôn rỗng, trong khi API có thể trả danh sách ảnh. Người dùng API đọc tài liệu sẽ hiểu sai.
  Căn cứ: Chỉ là chữ trong tài liệu, không mất dữ liệu, sửa chỉ một dòng và có thể làm cùng lượt bật kho ảnh.
  file: `data-api/README.md`
  severity: low
  Đề xuất: known-limits

- **capAnh lets S03 listings pick up image rows, which breaks the HT19 rule stated in the same file**
  Người dùng thấy gì: Ảnh của tin từ nhóm cộng đồng có thể ra công khai qua API nếu kho ảnh nạp nhầm chúng; hiện chưa bật nên chưa xảy ra.
  Căn cứ: Rủi ro chỉ thành thật khi kho ảnh được bật, lúc đó cần lời Mạnh; chưa lộ gì và sửa sau không đắt.
  file: `data-api/src/routes/listings.ts`
  severity: medium
  Đề xuất: known-limits

- **soAnh silently drops object_key rows that fail the pattern or host check, with no log or count**
  Người dùng thấy gì: Nếu định dạng đường dẫn ảnh do bên nạp chọn lệch với bên đọc, mọi tin sẽ hiện không ảnh mà không ai biết vì sao.
  Căn cứ: Hậu quả nhẹ là thiếu ảnh chứ không lộ hay mất dữ liệu; lỗi tự lộ ngay khi bật kho ảnh và sửa rẻ.
  file: `data-api/src/lib/anh-kho-rieng.ts`
  severity: low
  Đề xuất: known-limits

- **The public data-api README still says `media` is "always null" after this change**
  Người dùng thấy gì: Tài liệu công khai vẫn nói ảnh luôn rỗng dù API đã có thể trả ảnh.
  Căn cứ: Chỉ sai chữ trong tài liệu, không ảnh hưởng dữ liệu, sửa một dòng.
  file: `data-api/README.md`
  severity: low
  Đề xuất: known-limits

- **Hình dạng 2: fixture viết tay đúng khuôn bên đọc, bảng media_public không round-trip với bên ghi**
  Người dùng thấy gì: Nếu bảng ảnh thật do bên nạp tạo có tên cột khác, danh sách tin có thể báo lỗi thay vì chỉ thiếu ảnh. Chỉ lộ ra khi nối hai phần lại.
  Căn cứ: Không chạm dữ liệu thật hiện nay; lỗi sẽ thấy ngay lúc ghép với hàng nạp ảnh và sửa một truy vấn, hồ sơ đã nói trước.
  file: `data-api/test/anh-kho-rieng.test.ts`
  severity: medium
  Đề xuất: known-limits

- **Hình dạng 3: lời hứa «why nêu nghĩa của null» chỉ được đo bằng việc chữ «null» có mặt**
  Người dùng thấy gì: Phép kiểm mô tả trường ảnh hơi lỏng, nên nếu ai đó viết sai nghĩa của giá trị rỗng thì có thể không bị bắt. Người dùng API không bị ảnh hưởng trực tiếp.
  Căn cứ: Chỉ là phép kiểm tài liệu hơi lỏng, không ảnh hưởng người dùng và có phần khác vẫn bắt được đổi chữ chính.
  file: `data-api/test/anh-kho-rieng.test.ts`
  severity: low
  Đề xuất: wont-fix

Cụm ngoài vùng phủ: cluster: n-a (không đo được — không eval nào khai paths, hoặc dưới ngưỡng cụm).
