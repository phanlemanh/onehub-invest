# Review findings — data-api-v1-me (round 2)

## Trong hợp đồng

Không có finding nào map được vào AC.

## Ngoài hợp đồng — người quyết ở Gate 2

Các lỗi dưới đây nằm ngoài phạm vi đã duyệt ở Cổng Phạm vi và CHƯA qua bác bỏ đối kháng — người quyết, máy không sửa và không chấm thứ máy không được sửa.

- **/v1/me báo usage.calls = 0 cho khách không có trần lượt gọi, dù khách đã gọi thật**
  Người dùng thấy gì: Khách API không bị đặt trần lượt gọi sẽ thấy trên trang xem hạn mức của mình là hôm nay đã dùng 0 lượt, dù họ đã gọi nhiều lần. Số này sai nhưng không chặn ai gọi, không mất dữ liệu.
  Căn cứ: Chỉ làm số đọc sai ở khách không có trần, không ảnh hưởng việc phục vụ hay tiền; khách tự biết số lượt thật của mình, và có thể ghi rõ giới hạn này trong tài liệu rồi sửa ở một việc riêng.
  file: `data-api/src/routes/me.ts`
  severity: medium
  Đề xuất: known-limits

- **Hình dạng 3: resetsAt chỉ so với chính công thức của handler, không kiểm quan hệ «00:00 giờ VN kế tiếp của usage.day»**
  Người dùng thấy gì: Giờ hạn mức làm mới mỗi ngày hiện chưa được kiểm bằng một phép đo độc lập. Nếu sau này có người sửa nhầm múi giờ, bài kiểm tra vẫn báo xanh. Hiện tại khách vẫn thấy giờ đúng.
  Căn cứ: Không có lỗi nào đang xảy ra với khách, chỉ là lưới an toàn mỏng ở một chỗ, và có thể bổ sung phép kiểm bất cứ lúc nào với chi phí nhỏ.
  file: `data-api/test/v1-me.test.ts`
  severity: low
  Đề xuất: wont-fix

Cụm ngoài vùng phủ: cluster: n-a (không đo được — không eval nào khai paths, hoặc dưới ngưỡng cụm).
