## Trong hợp đồng

## Ngoài hợp đồng — người quyết ở Gate 2

Các lỗi dưới đây nằm ngoài phạm vi đã duyệt ở Cổng Phạm vi và CHƯA qua bác bỏ đối kháng — người quyết, máy không sửa và không chấm thứ máy không được sửa.

- **Hình dạng 4 (âm tính một mình, không ghim thông điệp): ca «thiếu scope» của SL-AC-4 nhận cả 401 lẫn 403**
  Người dùng thấy gì: Một phép thử ở màn sổ lệnh chấp nhận cả hai kiểu từ chối khi token thiếu quyền, nên có thể không phát hiện nếu lý do từ chối bị đổi. Người dùng cuối vẫn bị chặn đúng, chỉ là phép thử kém chặt.
  Căn cứ: Đây là độ chặt của một phép thử phụ, không làm ai mất hay lộ dữ liệu; cửa vẫn đóng với token thiếu quyền, và siết phép thử sau này rẻ.
  file: `app/tests/so-lenh.test.tsx`
  severity: medium
  Đề xuất: known-limits

- **Hình dạng 5 (tuyên quét lớp nhưng chỉ có ca điểm): probe r3 nói «cấy đủ biến thể trạng thái S03» nhưng chỉ có 6 kịch bản, không có ma trận viết trước**
  Người dùng thấy gì: Bản thử bổ sung cho cảnh báo máy thu im lặng chỉ phủ sáu tình huống chứ chưa phủ hết các tổ hợp. Một vài tổ hợp hiếm có thể chưa được kiểm bằng bản thử này.
  Căn cứ: Chỉ là tư liệu kiểm thêm ngoài phần đã ký, các tổ hợp chính đã có phép thử riêng; không gây mất dữ liệu và bổ sung sau không tốn nhiều.
  file: `_acceptance/dead-man-ngoai-may/evidence/cham-r3-dm-s03-bien-the.mjs.txt`
  severity: low
  Đề xuất: known-limits

- **Hình dạng 6 (đường dẫn hardcode ROOT): probe r3 import dead-man.mjs theo đường tuyệt đối của worktree cham1-vh4**
  Người dùng thấy gì: Bản thử bổ sung chỉ chạy đúng trên thư mục chấm hiện tại, chạy ở nơi khác có thể đo nhầm bản mã. Không ảnh hưởng đến cảnh báo thật mà người dùng nhận.
  Căn cứ: Tệp này chỉ là dấu vết của một lượt chấm đã qua, không chạy trong sản phẩm; sửa tốn công mà không đổi gì cho người dùng.
  file: `_acceptance/dead-man-ngoai-may/evidence/cham-r3-dm-s03-bien-the.mjs.txt`
  severity: low
  Đề xuất: wont-fix

- **Luật đóng dm-s03 đã đổi (chỉ đóng khi connected === true) nhưng runtime-map và bảng luật trong design doc vẫn ghi «đóng ở lượt lành đầu tiên» (r3)**
  Người dùng thấy gì: Người trực đọc tài liệu vận hành sẽ tưởng cảnh báo S03 tự đóng ngay khi hết đỏ. Thực tế nó chỉ đóng khi S03 nối lại thật, nên có thể thấy cảnh báo còn mở lâu hơn dự kiến.
  Căn cứ: Chỉ sai lệch chữ trong tài liệu, không làm mất hay sai cảnh báo nào, và sửa lại sau rất rẻ.
  file: `scripts/lib/dead-man.mjs`
  severity: low
  Đề xuất: known-limits

- **Hình dạng 6: đường dẫn ROOT viết cứng trong probe chấm r2 «biến thể connected null» (r3)**
  Người dùng thấy gì: Nếu ai phát lại phép đo cũ này ở một bản làm việc khác thì nó vẫn đo bản cũ. Người dùng cuối không bị ảnh hưởng gì.
  Căn cứ: Chỉ ảnh hưởng tệp bằng chứng của một vòng chấm đã xong, không chạm người dùng, và vòng chấm sau sẽ có bằng chứng mới.
  file: `_acceptance/dead-man-ngoai-may/evidence/cham-r2-dm-s03-bien-the-null.mjs.txt`
  severity: low
  Đề xuất: wont-fix

⚠ Cụm ngoài vùng phủ: 3/3 lỗi rơi vào file không bộ đo nào phủ (app/tests/so-lenh.test.tsx, _acceptance/dead-man-ngoai-may/evidence/cham-r3-dm-s03-bien-the.mjs.txt) — dừng và quyết: mở rộng hợp đồng hay rút phạm vi.
