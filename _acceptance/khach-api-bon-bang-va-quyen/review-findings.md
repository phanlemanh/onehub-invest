## Trong hợp đồng

(không có)

## Ngoài hợp đồng — người quyết ở Gate 2

Các lỗi dưới đây nằm ngoài phạm vi đã duyệt ở Cổng Phạm vi và CHƯA qua bác bỏ đối kháng — người quyết, máy không sửa và không chấm thứ máy không được sửa.

- **Thư mục con db/migrations/lui/ làm gãy hai ca của scripts/ci-test-module.test.mjs (copyFileSync gặp thư mục)**
  Người dùng thấy gì: Bước kiểm tự động của kho có thể báo đỏ trên PR này dù tính năng khách API không hỏng. Phải sửa một bài kiểm không thuộc hàng này hoặc dời tệp lùi sang chỗ khác.
  Căn cứ: Chỉ làm đỏ bước kiểm của kho chứ không mất hay lộ dữ liệu người dùng, nhưng chặn gộp PR nên cần một việc riêng để sửa, rẻ nếu làm sớm.
  file: `db/migrations/lui/lui-141.sql`
  severity: high
  Đề xuất: new-contract

- **141 now runs on every migrated test DB on the shared :5433 cluster. Concurrent runs race on the cluster-wide role, and nothing removes the role afterwards**
  Người dùng thấy gì: Khi nhiều bộ kiểm chạy cùng lúc trên máy, thỉnh thoảng một bộ có thể đỏ oan và để sót một tài khoản kỹ thuật. Người dùng cuối không bị ảnh hưởng.
  Căn cứ: Chỉ ảnh hưởng môi trường thử của đội, chạy lại là qua, không đụng dữ liệu thật; ghi lại là đủ.
  file: `db/migrations/141_khach_api.sql`
  severity: medium
  Đề xuất: known-limits

- **E9 (dong-thoi.mjs) fails whenever the role exists on the shared cluster, even when the PB13 commands it runs are clean**
  Người dùng thấy gì: Một phép kiểm phụ có thể báo đỏ oan sau khi tính năng được áp lên máy thu. Người dùng không thấy gì.
  Căn cứ: Chỉ là báo động giả trong bộ kiểm nghiệm, tự xử lý được bằng cách đọc lại kết quả; sửa sau rẻ.
  file: `_acceptance/khach-api-bon-bang-va-quyen/probes/dong-thoi.mjs`
  severity: medium
  Đề xuất: known-limits

- **Hình dạng 3/4 — ô phá thieu-mau chỉ kiểm chuỗi có mặt, xanh cả khi cả lược đồ mẫu dựng hỏng (không ghim quan hệ «chỉ api_keys thiếu»)**
  Người dùng thấy gì: Một phép thử độ nhạy của bộ kiểm có thể xanh vì lý do rộng hơn dự định, nên chứng cứ yếu hơn vẻ ngoài. Tính năng cho khách API không bị ảnh hưởng.
  Căn cứ: Chỉ làm bằng chứng nghiệm thu kém chặt, không ảnh hưởng người dùng; có thể ghi lại và siết khi có dịp.
  file: `_acceptance/khach-api-bon-bang-va-quyen/probes/pha.mjs`
  severity: medium
  Đề xuất: known-limits

- **Hình dạng 4 — E9 khẳng định âm tính một mình: «không role sót trên cụm dùng chung» không thể đỏ do cây đang kiểm**
  Người dùng thấy gì: Một dòng bằng chứng nói không có tài khoản kỹ thuật sót lại thực ra không thể phát hiện sai sót. Người dùng cuối không bị ảnh hưởng.
  Căn cứ: Chỉ làm yếu một bằng chứng phụ, không mất hay lộ dữ liệu; ghi lại là đủ.
  file: `_acceptance/khach-api-bon-bang-va-quyen/probes/dong-thoi.mjs`
  severity: medium
  Đề xuất: known-limits

- **Hình dạng 4 — nhánh DB cuối của bước lùi (d) nhận cả hai kết cục, không ghim nhánh DROP ROLE**
  Người dùng thấy gì: Bước gỡ tính năng có thể giữ lại tài khoản kỹ thuật mà bộ kiểm vẫn cho qua. Người dùng cuối không thấy khác biệt.
  Căn cứ: Hậu quả nhẹ, chỉ để sót một tài khoản kỹ thuật không có quyền đăng nhập, gỡ tay được; sửa sau không đắt.
  file: `_acceptance/khach-api-bon-bang-va-quyen/probes/pham-vi.mjs`
  severity: low
  Đề xuất: known-limits

Cụm ngoài vùng phủ: cluster: n-a (không đo được — không eval nào khai paths, hoặc dưới ngưỡng cụm).
