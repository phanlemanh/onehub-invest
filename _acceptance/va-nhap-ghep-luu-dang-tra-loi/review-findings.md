# Review findings: va-nhap-ghep-luu-dang-tra-loi (round 3)

## Trong hợp đồng

Không có finding nào map được vào AC.

## Ngoài hợp đồng — người quyết ở Gate 2

Các lỗi dưới đây nằm ngoài phạm vi đã duyệt ở Cổng Phạm vi và CHƯA qua bác bỏ đối kháng — người quyết, máy không sửa và không chấm thứ máy không được sửa.

- **Thước hồi quy E8 lọt qua (fail-open) khi không đọc được sha gốc**
  Người dùng thấy gì: Phép kiểm «test cũ không bị xoá dòng» có thể báo xanh mà không so sánh gì nếu máy chấm không có mốc gốc. Người dùng cuối không bị ảnh hưởng; chỉ làm giảm độ tin của bằng chứng nghiệm thu.
  Căn cứ: Lỗi chỉ xảy ra ở khâu chấm nội bộ khi môi trường thiếu mốc gốc, đã được ghi vào sổ chạy, và chấm lại ở máy đủ mốc là thấy ngay.
  file: `pipeline/scripts/label-nhap-ghep-hoi-quy.sh`
  severity: medium
  Đề xuất: known-limits

- **itest ai_calls bỏ qua khi thiếu DATABASE_URL, trái lệ các itest khác (dừng bằng lỗi)**
  Người dùng thấy gì: Nếu ai đó chạy bài kiểm sổ gọi model mà không có cơ sở dữ liệu thử, bài kiểm bị bỏ qua nhưng vẫn báo xanh. Người dùng cuối không gặp gì, chỉ là bằng chứng có thể xanh giả.
  Căn cứ: Đường chấm chính thức luôn cấp sẵn DB thử nên rủi ro chỉ khi chạy tay sai cách, và tự phát hiện được khi xem số ca bị bỏ qua.
  file: `pipeline/scripts/label-nhap-ghep-ai-calls.itest.mjs`
  severity: medium
  Đề xuất: known-limits

- **Cờ --ghi-dang nuốt luôn cờ kế tiếp, nên `--ghi-dang --thu` biến lượt chạy thử thành lượt ghi thật**
  Người dùng thấy gì: Nếu người vận hành gõ thiếu tên tệp ở cờ lưu trả lời, lệnh chạy thử có thể bị hiểu nhầm và ghi nháp thật vào thẻ cùng sổ gọi model. Chỉ nháp chưa có nhãn người bị ghi, và chạy lại được.
  Căn cứ: Hậu quả nhẹ vì chỉ ghi nháp chưa duyệt, không đụng nhãn người, chỉ xảy ra khi gõ sai lệnh và người vận hành tự kiểm lại được.
  file: `pipeline/label-nhap-ghep.mjs`
  severity: low
  Đề xuất: known-limits

- **Kiểm hồi quy E8 xanh giả khi `git diff` lỗi: `|| true` nuốt mã thoát của cả đường ống**
  Người dùng thấy gì: Phép kiểm «test cũ không bị xoá dòng» có thể báo xanh giả khi máy chấm thiếu mốc gốc. Người dùng cuối không bị ảnh hưởng.
  Căn cứ: Là điểm yếu của công cụ chấm nội bộ, đã ghi nhận trong sổ chạy, sửa sau không làm mất dữ liệu nào.
  file: `pipeline/scripts/label-nhap-ghep-hoi-quy.sh`
  severity: medium
  Đề xuất: known-limits

- **Hình dạng 4 (assertion âm tính một mình): E8 chỉ kiểm «không có dòng xoá lạ», không có đối chứng dương nào cho thấy phép so đã thực sự chạy**
  Người dùng thấy gì: Phép kiểm hồi quy không tự chứng minh là đã so sánh thật, nên khi mốc gốc hỏng nó vẫn báo xanh. Người dùng cuối không bị ảnh hưởng.
  Căn cứ: Chỉ làm giảm độ chắc của bằng chứng nghiệm thu nội bộ, không ảnh hưởng dữ liệu hay màn người dùng, và đã được ghi vào sổ chạy.
  file: `pipeline/scripts/label-nhap-ghep-hoi-quy.sh`
  severity: medium
  Đề xuất: known-limits

⚠ Cụm ngoài vùng phủ: 3/5 lỗi rơi vào file không bộ đo nào phủ (pipeline/scripts/label-nhap-ghep-hoi-quy.sh) — dừng và quyết: mở rộng hợp đồng hay rút phạm vi.
