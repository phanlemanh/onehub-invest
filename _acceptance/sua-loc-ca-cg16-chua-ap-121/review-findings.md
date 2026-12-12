# Review findings: sua-loc-ca-cg16-chua-ap-121 (round 1)

## Trong hợp đồng

Không có finding nào map được vào AC.

## Ngoài hợp đồng — người quyết ở Gate 2

Các lỗi dưới đây nằm ngoài phạm vi đã duyệt ở Cổng Phạm vi và CHƯA qua bác bỏ đối kháng — người quyết, máy không sửa và không chấm thứ máy không được sửa.

- **Probe phạm vi bỏ qua mã thoát của pre-merge-check, hỏng hạ tầng vẫn báo ĐẠT**
  Người dùng thấy gì: Nếu bước kiểm tra trước khi gộp tự hỏng, phép kiểm phạm vi vẫn có thể báo đạt. Khi đó người duyệt có thể tin nhầm là phạm vi đã sạch.
  Căn cứ: Chỉ ảnh hưởng độ tin cậy của phép kiểm nội bộ, không đổi hành vi sản phẩm; người duyệt chạy lại là phát hiện được, và lưới chính của CI vẫn còn.
  file: `_acceptance/sua-loc-ca-cg16-chua-ap-121/probes/pham-vi.sh`
  severity: medium
  Đề xuất: known-limits

- **pham-vi.sh bỏ qua mã thoát của pre-merge-check: cổng hỏng hạ tầng (exit 2) vẫn in «không báo hồ sơ» rồi ĐẠT**
  Người dùng thấy gì: Khi cổng kiểm hỏng giữa chừng, phép kiểm phạm vi vẫn in đạt, nên có thể cho cảm giác an toàn sai.
  Căn cứ: Hậu quả nhẹ và tự lộ khi chạy lại hoặc khi CI chính chạy; không mất dữ liệu, sửa sau không đắt.
  file: `_acceptance/sua-loc-ca-cg16-chua-ap-121/probes/pham-vi.sh`
  severity: medium
  Đề xuất: known-limits

- **Phép đếm «đổi đúng một dòng» trong pham-vi.sh bỏ sót dòng trống và dòng bắt đầu bằng -/+**
  Người dùng thấy gì: Nếu ai đó thêm hay bỏ một dòng trống trong tệp kiểm thử đã ký, phép kiểm vẫn báo chỉ đổi một dòng. Sai lệch này vô hại về chức năng.
  Căn cứ: Dòng trống không đổi hành vi nào của người dùng, chi phí sửa lớn hơn hậu quả; người duyệt vẫn thấy khi đọc bản thay đổi.
  file: `_acceptance/sua-loc-ca-cg16-chua-ap-121/probes/pham-vi.sh`
  severity: low
  Đề xuất: wont-fix

- **Hình dạng 2: fixture viết tay đúng khuôn bên đọc. Dòng nhật ký của E2 tự gõ, không lấy từ đầu ra thật của xepHangGia**
  Người dùng thấy gì: Phép kiểm dùng dòng nhật ký gõ tay nên sẽ không phát hiện nếu sau này chữ nhật ký thật đổi. Khi đó ca kiểm thử có thể đỏ lại mà phép kiểm vẫn xanh.
  Căn cứ: Rủi ro chỉ xảy ra nếu có người đổi chữ nhật ký sau này, ca kiểm thử chính trên CI sẽ báo ngay; không ảnh hưởng người dùng.
  file: `_acceptance/sua-loc-ca-cg16-chua-ap-121/probes/loc.mjs`
  severity: medium
  Đề xuất: known-limits

Cụm ngoài vùng phủ: cluster: n-a (không đo được — không eval nào khai paths, hoặc dưới ngưỡng cụm).
