# Review findings: listings-kiem-tham-so-o-bien (round 2)

## Trong hợp đồng

Không có finding nào.

## Ngoài hợp đồng — người quyết ở Gate 2

Các lỗi dưới đây nằm ngoài phạm vi đã duyệt ở Cổng Phạm vi và CHƯA qua bác bỏ đối kháng — người quyết, máy không sửa và không chấm thứ máy không được sửa.

- **Hình dạng 4 (assertion âm tính một mình, không có đối chứng): ô kẹp minBelowMedianPct=-5 so với 0 không bao giờ đỏ được trên đường bảng hạng, kể cả khi đã so trọn tập**
  Người dùng thấy gì: Bài kiểm không phát hiện được nếu ai đó bỏ quy tắc kẹp ngưỡng giá tốt về khoảng 0–50 trên đường dùng bảng hạng. Người dùng không thấy khác biệt nào hôm nay, vì kết quả vẫn đúng.
  Căn cứ: Hành vi hiện tại đúng và không ảnh hưởng người dùng; chỉ là lưới an toàn về sau yếu hơn, và bổ sung sau rẻ, không mất hay lộ dữ liệu.
  file: `data-api/test/listings-tham-so.test.ts`
  severity: medium
  Đề xuất: known-limits

Cụm ngoài vùng phủ: cluster: n-a (không đo được — không eval nào khai paths, hoặc dưới ngưỡng cụm).
