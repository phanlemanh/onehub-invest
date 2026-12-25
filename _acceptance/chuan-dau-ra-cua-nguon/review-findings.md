# Review findings: chuan-dau-ra-cua-nguon (round 3)

## Trong hợp đồng

Không có finding nào.

## Ngoài hợp đồng — người quyết ở Gate 2

Các lỗi dưới đây nằm ngoài phạm vi đã duyệt ở Cổng Phạm vi và CHƯA qua bác bỏ đối kháng — người quyết, máy không sửa và không chấm thứ máy không được sửa.

- **Nhãn trạng thái nguồn tự đặt, lệch từ vựng chuẩn của CONTEXT.md**
  Người dùng thấy gì: Cùng một nguồn có thể được gọi là «Chưa thu» trên trang quản lý nguồn nhưng là «nháp» trong kết quả của lệnh kiểm. Người đọc hai nơi có thể tưởng đó là hai trạng thái khác nhau.
  Căn cứ: Chỉ khác cách gọi, không đổi kết luận đạt hay lệch và không lộ dữ liệu; chữ đang dùng nằm trong tiêu chí đã duyệt nên nếu đổi cần người duyệt đồng ý, còn việc đổi thì rẻ.
  file: `scripts/chuan-dau-ra/xet.mjs`
  severity: low
  Đề xuất: known-limits

- **Hình dạng 3 (assert «chuỗi có mặt» thay cho quan hệ), kèm hình dạng 2: ca canh ghi chú số trang S01 bỏ đúng con số mà lichThu() đọc, nên bộ thu đổi khuôn vẫn xanh**
  Người dùng thấy gì: Nếu sau này bộ thu S01 đổi cách ghi số trang, phép kiểm không báo, và lệnh có thể báo «đạt» cho S01 dù lượt thu tuần đã hỏng.
  Căn cứ: Hôm nay kết luận vẫn đúng và không lộ dữ liệu, nhưng rủi ro là báo đạt sai một cách im lặng nếu bộ thu đổi, người dùng khó tự nhận ra; siết phép kiểm sau này tốn ít công.
  file: `scripts/chuan-dau-ra.test.mjs`
  severity: medium
  Đề xuất: known-limits

Cụm ngoài vùng phủ: cluster: n-a (không đo được — không eval nào khai paths, hoặc dưới ngưỡng cụm).
