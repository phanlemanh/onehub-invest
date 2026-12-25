# Review findings: so-luot-chay-s06 (round 2)

## Trong hợp đồng

Không có finding nào ở round này.

## Ngoài hợp đồng — người quyết ở Gate 2

Các lỗi dưới đây nằm ngoài phạm vi đã duyệt ở Cổng Phạm vi và CHƯA qua bác bỏ đối kháng — người quyết, máy không sửa và không chấm thứ máy không được sửa.

- **Plist của job mới nằm ngoài pipeline/cron nên màn job trên Ops sẽ không bao giờ thấy lịch com.oneinvest.so-luot-chay (r1)**
  Người dùng thấy gì: Sau khi cài lịch, người vận hành sẽ không thấy việc nạp sổ lượt chạy trong danh sách việc chạy nền trên trang Ops. Nếu nó hỏng hoặc ngừng chạy, chỉ biết được khi mở nhật ký.
  Căn cứ: Không mất hay lộ dữ liệu, chỉ thiếu tầm nhìn trong lúc kênh báo lỗi vốn đang tắt; ghi thành hạn chế đã biết để xử lý ở bước triển khai hoặc hàng làm màn Ops.
  file: `pipeline/so-luot-chay/com.oneinvest.so-luot-chay.plist`
  severity: medium
  Đề xuất: known-limits

Cụm ngoài vùng phủ: cluster: n-a (không đo được — không eval nào khai paths, hoặc dưới ngưỡng cụm).
