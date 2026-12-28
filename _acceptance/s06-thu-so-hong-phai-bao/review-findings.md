# Review findings: s06-thu-so-hong-phai-bao (vòng 2)

## Trong hợp đồng

Không có mục nào.

## Ngoài hợp đồng — người quyết ở Gate 2

Các lỗi dưới đây nằm ngoài phạm vi đã duyệt ở Cổng Phạm vi và CHƯA qua bác bỏ đối kháng — người quyết, máy không sửa và không chấm thứ máy không được sửa.

- **Hai mã thoát mới (4, 7) và sổ cho-nap.json không có ở chỗ nào người vận hành đọc**
  Người dùng thấy gì: Người vận hành gặp lượt thu số báo hỏng kiểu mới thì không tìm được hướng dẫn nào nói nó nghĩa là gì. Nếu danh sách số chờ nạp bị hỏng, mọi lượt sau đều dừng cho tới khi có người tự mò ra cách sửa.
  Căn cứ: Lượt hỏng vẫn được báo rõ nên không mất số một cách âm thầm và không lộ dữ liệu, còn bổ sung hướng dẫn sau thì rẻ.
  file: `pipeline/thu-so-s06.mjs`
  severity: low
  Đề xuất: known-limits

- **Hình dạng 2 (fixture viết tay đúng khuôn bên đọc): ca «thân rỗng» của E2 tự trả đáp án cho phép dò trang rỗng**
  Người dùng thấy gì: Nếu sau này có thay đổi làm hỏng việc nhận ra trang trắng, bộ kiểm chạy hằng ngày sẽ không phát hiện. Khi đó lượt thu có thể không báo đúng là nguồn đang trả trang trống.
  Căn cứ: Hiện người dùng chưa gặp hậu quả nào và phép đo bằng trình duyệt thật vẫn kiểm chỗ này, nên rủi ro chỉ xuất hiện khi mã đổi về sau.
  file: `pipeline/scripts/thu-so-s06-hong.test.mjs`
  severity: medium
  Đề xuất: known-limits

- **Hình dạng 2 (fixture viết tay đúng khuôn bên đọc): E1 khai «trang tin thật đã gỡ nút» nhưng trang là vài thẻ HTML tự gõ**
  Người dùng thấy gì: Việc phát hiện trang tin đã mất nút hiện số mới được thử trên trang mẫu tự viết, chưa thử trên trang thật. Trang thật có thể bị xếp nhầm sang loại tin hết hạn hay bị chặn, khiến đợt hỏng không được báo đúng.
  Căn cứ: Không mất hay lộ dữ liệu, có thể đối chiếu bằng số đếm của các lượt thật sau khi chạy, và mục này đã được đề xuất ghi hạn chế ở vòng trước.
  file: `_acceptance/s06-thu-so-hong-phai-bao/probes/lich.mjs`
  severity: low
  Đề xuất: known-limits

Cụm ngoài vùng phủ: cluster: n-a (không đo được — không eval nào khai paths, hoặc dưới ngưỡng cụm).
