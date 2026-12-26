# Review findings: script-kiem-dung-tren-mac-mini (round 1)

## Trong hợp đồng

Không có.

## Ngoài hợp đồng — người quyết ở Gate 2

Các lỗi dưới đây nằm ngoài phạm vi đã duyệt ở Cổng Phạm vi và CHƯA qua bác bỏ đối kháng — người quyết, máy không sửa và không chấm thứ máy không được sửa.

- **E1 khai thiếu tệp đối chứng rang/check-db-autostart-truoc-vong.sh trong paths**
  Người dùng thấy gì: Người vận hành không thấy gì khác khi chạy lệnh kiểm. Chỉ là nếu sau này bản dùng để so sánh bị đổi, hồ sơ nghiệm thu có thể không tự nhắc phải chấm lại.
  Căn cứ: Hậu quả nhẹ, không mất hay lộ dữ liệu, kết quả hôm nay chưa sai và sửa sau rất rẻ.
  file: `_acceptance/script-kiem-dung-tren-mac-mini/evals.yaml`
  severity: low
  Đề xuất: known-limits

- **E1 chạy tệp đối chứng rang/check-db-autostart-truoc-vong.sh nhưng không khai trong paths, nên bằng chứng E1 không bị báo cũ khi tệp ấy đổi**
  Người dùng thấy gì: Lệnh kiểm vẫn cho kết quả như cũ. Rủi ro duy nhất là một thay đổi ở bản so sánh cũ không làm hồ sơ nghiệm thu bị đánh dấu cần chấm lại.
  Căn cứ: Chỉ ảnh hưởng việc theo dõi bằng chứng nội bộ, không đụng dữ liệu, hiện chưa làm sai kết quả nào và bổ sung sau rất rẻ.
  file: `_acceptance/script-kiem-dung-tren-mac-mini/evals.yaml`
  severity: low
  Đề xuất: known-limits

- **Hình dạng 3 (assert «chuỗi có mặt» thay cho quan hệ giá trị): «thoát 1» khớp cả «thoát 16», «thoát 128» nên phép giải mã LastExitStatus không được đo**
  Người dùng thấy gì: Hiện lệnh báo đúng lần chạy trước lỗi ra sao. Nhưng nếu sau này ai sửa làm con số lỗi bị báo sai, các phép tự kiểm vẫn báo đạt và người vận hành có thể bị dẫn sai khi tìm nguyên nhân.
  Căn cứ: Không ảnh hưởng việc báo đỏ hay xanh và không mất dữ liệu, chỉ có nguy cơ sai con số chẩn đoán trong tương lai; siết lại sau rất rẻ.
  file: `scripts/check-db-autostart.test.mjs`
  severity: medium
  Đề xuất: known-limits

⚠ Cụm ngoài vùng phủ: 2/3 lỗi rơi vào file không bộ đo nào phủ (_acceptance/script-kiem-dung-tren-mac-mini/evals.yaml) — dừng và quyết: mở rộng hợp đồng hay rút phạm vi.
