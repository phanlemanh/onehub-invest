# Review findings: doc-json-khoa-khong-nhay (round 2)

## Trong hợp đồng

Không có finding nào.

## Ngoài hợp đồng — người quyết ở Gate 2

Các lỗi dưới đây nằm ngoài phạm vi đã duyệt ở Cổng Phạm vi và CHƯA qua bác bỏ đối kháng — người quyết, máy không sửa và không chấm thứ máy không được sửa.

- **Hình dạng 2 (fixture viết tay đúng khuôn bên đọc) kèm hình dạng 3 (chỉ kiểm chuỗi có mặt trong khi lời hứa là quan hệ): AC5-AC-2 không nối câu hỏi với bộ đọc khuôn**
  Người dùng thấy gì: Phép kiểm hiện tại có thể không bắt được trường hợp câu hỏi gửi cho model và bộ đọc kết quả lệch nhau. Khi đó ảnh sạch có thể bị đánh dấu lỗi và không ra công khai, nên nguy cơ là mất ảnh chứ không lộ ảnh.
  Căn cứ: Nếu lệch xảy ra thì ảnh bị giữ lại chứ không lộ ra ngoài, và sửa được sau khi thấy tín hiệu, nên ghi lại làm giới hạn đã biết là đủ.
  file: `pipeline/lib/anh-cong-khai-khuon.test.mjs`
  severity: low
  Đề xuất: known-limits

## Chưa adversarial-verify (refuter chết)

Không có mục nào.

Cụm ngoài vùng phủ: cluster: n-a (không đo được — không eval nào khai paths, hoặc dưới ngưỡng cụm).
