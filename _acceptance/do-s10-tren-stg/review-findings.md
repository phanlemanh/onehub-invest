# Review findings: do-s10-tren-stg (round 1)

## Trong hợp đồng

Không có.

## Ngoài hợp đồng — người quyết ở Gate 2

Các lỗi dưới đây nằm ngoài phạm vi đã duyệt ở Cổng Phạm vi và CHƯA qua bác bỏ đối kháng — người quyết, máy không sửa và không chấm thứ máy không được sửa.

- **Ca AU12-AC-6 vỡ vì lược đồ thử của nó không có bảng stg_s10_stock mà câu đo S10 mới cần**
  Người dùng thấy gì: Người dùng cổng không thấy khác gì, nhưng đội phát triển chạy bộ kiểm trên bản chép dữ liệu máy thu sẽ gặp một ca đỏ mà hệ thống kiểm tự động không báo trước.
  Căn cứ: Không mất hay lộ dữ liệu, nhưng một ca đỏ để lại sẽ làm nhiễu mọi lượt kiểm sau và không tự hết khi chạy lại, nên cần được giao xử lý sớm thay vì chỉ ghi nhận.
  file: `app/src/lib/freshness.ts`
  severity: medium
  Đề xuất: new-contract

- **Ca AU12-AC-6 của app gãy vì lược đồ tạm thiếu stg_s10_stock mà câu đo S10 mới đọc**
  Người dùng thấy gì: Trang vận hành không đổi với người dùng, nhưng bộ kiểm của ứng dụng sẽ đỏ khi chạy trên bản chép dữ liệu máy thu, khiến người làm việc sau tưởng mình làm hỏng.
  Căn cứ: Không ảnh hưởng dữ liệu hay người dùng cuối, song chạy lại không hết đỏ và sẽ chặn hoặc làm nhiễu các việc sau, trong khi chi phí xử lý nhỏ.
  file: `app/tests/coverage-cloud-got-tang-a.test.tsx`
  severity: medium
  Đề xuất: new-contract

- **Hình dạng 5 — tuyên quét «mọi mã đang đo» nhưng tập mã tự khép vào mẫu: FR1-AC-5 thiếu S07**
  Người dùng thấy gì: Lời hứa «các nguồn khác không đổi độ tươi» chưa được kiểm trên dữ liệu mẫu cho ít nhất một nguồn đang thu; nếu nguồn đó lệch thì phép kiểm mẫu không báo.
  Căn cứ: Đây là chỗ hở của phép kiểm chứ chưa thấy sai kết quả nào, không mất hay lộ dữ liệu, và có thể bổ sung sau với chi phí thấp.
  file: `scripts/check-freshness.test.mjs`
  severity: low
  Đề xuất: known-limits

- **Hình dạng 2 — bản thu S10 viết tay theo khuôn bên đọc, không đi qua bộ ghi thật**
  Người dùng thấy gì: Nếu sau này bộ thu đổi cách ghi bản thu, phép kiểm này vẫn xanh và không cảnh báo sớm rằng độ tươi của bảng hàng chủ đầu tư có thể sai.
  Căn cứ: Rủi ro chỉ xuất hiện khi bộ thu đổi, việc mà hàng này không đụng tới, không mất hay lộ dữ liệu và kho đã có phép kiểm khác đi qua bộ ghi thật.
  file: `scripts/check-freshness.test.mjs`
  severity: low
  Đề xuất: known-limits

Cụm ngoài vùng phủ: cluster: n-a (không đo được — không eval nào khai paths, hoặc dưới ngưỡng cụm).
