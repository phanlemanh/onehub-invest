# Review findings: s01-quet-them-giua-tuan (round 1)

## Trong hợp đồng

Không có.

## Ngoài hợp đồng — người quyết ở Gate 2

Các lỗi dưới đây nằm ngoài phạm vi đã duyệt ở Cổng Phạm vi và CHƯA qua bác bỏ đối kháng — người quyết, máy không sửa và không chấm thứ máy không được sửa.

- **E5 chạy trọn hai tệp test có sẵn nhưng `paths` thiếu các tệp bọc mà hai test đó chạy**
  Người dùng thấy gì: Sau này nếu một lịch thu khác bị sửa, kết quả kiểm cũ vẫn có thể hiện đạt dù không còn đúng, nên lỗi có thể lộ ra muộn.
  Căn cứ: Người dùng chưa gặp gì và không mất hay lộ dữ liệu; chỉ là lưới kiểm lại hẹp hơn mức nên có, ghi nhận để biết và bổ sung sau với chi phí thấp.
  file: `_acceptance/s01-quet-them-giua-tuan/evals.yaml`
  severity: low
  Đề xuất: known-limits

- **Hình 3 (assert «chuỗi có mặt» thay cho quan hệ mới = cũ): cảnh smoke «lành» và «0 thẻ» của ZC36 không còn so dãy lời gọi**
  Người dùng thấy gì: Nếu về sau lượt thu thử vô tình làm thêm một bước thừa hay ngủ lâu sau khi thành công, phép kiểm cũ có thể không phát hiện.
  Căn cứ: Hành vi hiện tại không sai và không lộ dữ liệu; ca kiểm mới của việc này vẫn so đủ các thao tác của ngày thường, nên rủi ro còn lại nhỏ và có thể siết sau.
  file: `_acceptance/lich-thu-trong-kho-in-gio-tung-buoc/probes/truoc-sau.mjs`
  severity: medium
  Đề xuất: known-limits

- **Hình 4 (assertion âm tính một mình): chiều đỏ AC-1 «tệp bọc trước vòng cho trần một trang» chỉ kiểm «khác 15», lời đỏ tự viết**
  Người dùng thấy gì: Một phép kiểm đối chứng chưa đủ chặt để chứng tỏ bản cũ thật sự chỉ quét một trang; việc quét 15 trang tối thứ Tư không bị ảnh hưởng.
  Căn cứ: Người dùng không thấy khác biệt và không có dữ liệu nào bị đụng tới; chỉ độ tin của bằng chứng yếu hơn một chút, ghi lại là đủ.
  file: `scripts/s01-giua-tuan.test.mjs`
  severity: low
  Đề xuất: known-limits

- **Hình 4 (không ghim thông điệp): chiều đỏ AC-2 «bỏ điều kiện ngày bắt đầu» khớp tên ca, nên bản phá hỏng kiểu gì cũng tính là đỏ đúng**
  Người dùng thấy gì: Phép kiểm chưa chứng minh được rằng nếu mất điều kiện ngày bắt đầu thì sẽ bị phát hiện đúng lý do, nên một lỗi quét sớm về sau có thể khó được bảo đảm là bị bắt.
  Căn cứ: Hiện không có hậu quả với người dùng hay dữ liệu; chỉ là bằng chứng phòng ngừa yếu, có thể siết lại rẻ khi có dịp sửa tiếp.
  file: `scripts/s01-giua-tuan.test.mjs`
  severity: low
  Đề xuất: known-limits

⚠ Cụm ngoài vùng phủ: 2/4 lỗi rơi vào file không bộ đo nào phủ (_acceptance/s01-quet-them-giua-tuan/evals.yaml, _acceptance/lich-thu-trong-kho-in-gio-tung-buoc/probes/truoc-sau.mjs) — dừng và quyết: mở rộng hợp đồng hay rút phạm vi.
