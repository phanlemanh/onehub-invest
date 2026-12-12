## Trong hợp đồng

- **Trang Lớp dữ liệu và hạn mức nói mọi lời gọi tin rao đều trả hai đầu X-Contact-*, nhưng mã có lúc bỏ X-Contact-Remaining**
  AC: AC-11
  file: `data-api/src/docs/tham-chieu.ts:72`
  severity: low
  source: bugs
  detail: Trang viết: «Với khoá có lớp L3 … Lời gọi tin rao trả hai đầu: X-Contact-Limit …; X-Contact-Remaining …». Trong `data-api/src/lib/lien-he.ts` (ganLienHe, khoảng dòng 87–103), `tong` khởi tạo là `null` và chỉ được gán khi `can.length > 0` và `giaLienHe` chạy thành công. Dòng ghi đầu là `if (tong !== null) c.header("X-Contact-Remaining", …)`. Vì vậy khi khoá có L3, X-Contact-Remaining vắng mặt trong hai trường hợp: (a) trang kết quả không có tin nào đủ điều kiện gắn liên hệ (mọi tin là rent_st, hoặc không tin nào có tên hay số người bán); (b) bộ đếm lỗi. Trường hợp (a) là đường chạy bình thường. Trang chỉ nêu trường hợp bộ đếm lỗi, và chỉ nói tin vẫn được trả, không nói đầu bị bỏ. Khách đọc X-Contact-Remaining theo lời trang sẽ không có giá trị ở các lời gọi đó. E14 (AC-11) chấm đúng câu «trang nói đúng điều mã làm, gồm tên đầu», nên cần sửa câu trên trang, ví dụ: «X-Contact-Remaining chỉ có khi lời gọi có tin cần khối liên hệ và bộ đếm đọc được».

## Ngoài hợp đồng — người quyết ở Gate 2

Các lỗi dưới đây nằm ngoài phạm vi đã duyệt ở Cổng Phạm vi và CHƯA qua bác bỏ đối kháng — người quyết, máy không sửa và không chấm thứ máy không được sửa.

- **tham-chieu.ts chép lại NHAN_LOP, duongCuaLop và cách dựng bảng lớp của pages.ts thay vì dùng chung**
  Người dùng thấy gì: Hai trang tài liệu giữ hai bản nhãn lớp riêng. Sau này nếu ai đổi nhãn ở một trang mà quên trang kia thì hai trang sẽ ghi khác nhau.
  Căn cứ: Hiện hai trang đang khớp nhau, khách không thấy gì sai. Rủi ro chỉ xuất hiện khi sửa nhãn sau này và sửa lại rẻ.
  file: `data-api/src/docs/tham-chieu.ts`
  severity: low
  Đề xuất: known-limits

- **Hình dạng 3 (chuỗi có mặt thay cho quan hệ): soatLop không gắn đường với đúng lớp, và một đường bị che bởi đường khác**
  Người dùng thấy gì: Nếu sau này có người đặt nhầm một đường vào sai lớp trên trang tài liệu, bộ kiểm tra có thể không báo lỗi. Khách đọc tài liệu sẽ thấy lớp ghi sai.
  Căn cứ: Trang hiện đúng nên chưa ai bị ảnh hưởng. Lỗi chỉ lộ khi có sửa nhầm về sau, khách tự phát hiện được qua thử gọi, và vá test sau không đắt.
  file: `data-api/test/docs-tham-chieu.test.ts`
  severity: medium
  Đề xuất: known-limits

- **Hình dạng 3 (đo cùng có mặt thay cho cặp code–HTTP của cùng một lời phát): cửa sổ bốn dòng làm bẩn tập HTTP, dòng sai vẫn xanh**
  Người dùng thấy gì: Bộ kiểm tra có thể không bắt được nếu trang Mã lỗi ghi sai mã HTTP cho một số mã lỗi. Khách có thể đọc sai mã trạng thái cho lỗi đó.
  Căn cứ: Trang hiện chưa được chỉ ra là sai, nên khách chưa bị hại. Khả năng ghi sai về sau thấp và sửa test sau không tốn nhiều.
  file: `data-api/test/docs-tham-chieu.test.ts`
  severity: medium
  Đề xuất: known-limits

- **Hình dạng 2 (fixture viết tay đứng thay vật thật): tập «trang đang phục vụ» là hằng TRANG_PB29 viết tay, không đọc từ router**
  Người dùng thấy gì: Nếu sau này có người thêm một trang tài liệu mà không đưa vào thanh điều hướng, bộ kiểm tra có thể không phát hiện và trang đó không được soát tên nguồn.
  Căn cứ: Hiện không có trang nào như vậy nên khách không bị ảnh hưởng. Chỉ là lỗ hổng phòng ngừa và vá sau không đắt.
  file: `data-api/test/docs-tham-chieu.test.ts`
  severity: medium
  Đề xuất: known-limits

- **Hình dạng 4 (âm tính một mình): kiểm «không in con số trần» không có chiều đỏ, và regex chỉ bắt số đứng trước chữ**
  Người dùng thấy gì: Bộ kiểm tra có thể bỏ sót khi ai đó ghi một con số hạn mức dạng khác lên trang tài liệu. Số này sẽ lệch khi hạn mức đổi.
  Căn cứ: Trang hiện không in số nào nên chưa có sai lệch. Rủi ro chỉ xảy ra khi có người cố ý thêm số và sửa sau rẻ.
  file: `data-api/test/docs-tham-chieu.test.ts`
  severity: low
  Đề xuất: known-limits

- **Hình dạng 3 (chỉ đo có mặt và cùng ngày, không đo quan hệ phiên bản ↔ commit): soatNhatKy chấp nhận bất kỳ commit nào cùng ngày**
  Người dùng thấy gì: Nhật ký thay đổi có thể trỏ tới một commit cùng ngày nhưng không phải commit thật sự đặt phiên bản đó. Người đọc theo liên kết sẽ thấy commit không liên quan.
  Căn cứ: Ảnh hưởng nhỏ, chỉ làm người tra cứu lịch sử mất công thêm. Không mất dữ liệu và sửa mục nhật ký sau rất rẻ.
  file: `data-api/test/docs-tham-chieu.test.ts`
  severity: low
  Đề xuất: known-limits

Cụm ngoài vùng phủ: cluster: n-a (không đo được — không eval nào khai paths, hoặc dưới ngưỡng cụm).
