# Review findings: ci-test-local-chay-user-thuong (round 2)

## Trong hợp đồng

(không có)

## Ngoài hợp đồng — người quyết ở Gate 2

Các lỗi dưới đây nằm ngoài phạm vi đã duyệt ở Cổng Phạm vi và CHƯA qua bác bỏ đối kháng — người quyết, máy không sửa và không chấm thứ máy không được sửa.

- **GOC lấy đường dẫn bằng new URL(import.meta.url).pathname, lệch pattern fileURLToPath của kho, rồi dùng làm nguồn mount docker**
  Người dùng thấy gì: Phép thử kiểm tra quyền ghi tệp trong container có thể gắn nhầm thư mục khi kho nằm ở đường dẫn có dấu cách hoặc chữ có dấu. Khi đó phép thử có thể báo xanh dù không chạy trên kho thật. Với đường dẫn hiện tại thì chưa sai.
  Căn cứ: Hậu quả nhẹ: chỉ ảnh hưởng một phép thử nội bộ và chỉ khi đặt kho ở thư mục tên đặc biệt, không mất hay lộ dữ liệu, sửa sau rẻ và an toàn.
  file: `scripts/ci-test-local.test.mjs`
  severity: low
  Đề xuất: known-limits

- **Thêm hồ sơ _acceptance/ci-test-local-chay-user-thuong mà không sinh lại PRODUCT-MAP.md và LO-TRINH.html, nên job gate của CI sẽ đỏ (r1 · tệp đã đổi)**
  Người dùng thấy gì: Khi mở PR, bước kiểm của CI sẽ báo đỏ vì bản đồ sản phẩm và trang lộ trình chưa cập nhật theo hồ sơ mới, nên PR không gộp được cho tới khi sinh lại hai tệp đó.
  Căn cứ: Chỉ làm chậm việc gộp, không mất hay lộ dữ liệu, và sinh lại hai tệp rồi đẩy lên là gỡ được ngay với chi phí rất nhỏ.
  file: `_acceptance/ci-test-local-chay-user-thuong/evals.yaml`
  severity: high
  Đề xuất: new-contract

- **Cờ --user áp cho cả năm job ở chế độ sạch, nhưng evals chỉ chấm job app (r1)**
  Người dùng thấy gì: Bốn job kiểm còn lại (pipeline, agent, data-api, scripts) giờ cũng chạy bằng user thường mà chưa ai thử, nên có thể đỏ bất ngờ ở lượt chạy đủ năm job kế tiếp.
  Căn cứ: Nếu có đỏ thì chỉ thấy ngay ở lượt kiểm cục bộ, không ảnh hưởng người dùng cuối, và người vận hành chạy lại để biết chắc.
  file: `scripts/ci-test-local.mjs`
  severity: low
  Đề xuất: known-limits

- **nguoiChay() ném lỗi sau khi đã khởi động container PostGIS, container service bị bỏ lại (r1)**
  Người dùng thấy gì: Nếu chạy kiểm bằng tài khoản root, script báo lỗi nhưng để lại một container cơ sở dữ liệu chạy ngầm, chiếm tài nguyên máy cho tới khi ai đó xoá tay.
  Căn cứ: Chỉ xảy ra khi chạy sai cách bằng root, hậu quả là tốn tài nguyên máy, không mất dữ liệu, và xoá container bằng một lệnh là xong.
  file: `scripts/ci-test-local.mjs`
  severity: low
  Đề xuất: known-limits

- **Hình dạng 3: kiểm «chuỗi có mặt» cho HOME, trong khi lời hứa là quan hệ vị trí giữa các đối số (r1 · tệp đã đổi)**
  Người dùng thấy gì: Bài kiểm có thể vẫn xanh dù biến thư mục nhà đặt sai chỗ, nên một lỗi sắp xếp đối số về sau có thể lọt qua mà không báo.
  Căn cứ: Rủi ro thấp vì các lượt chạy thật của job app sẽ lộ ngay nếu thư mục nhà thiếu, và sửa bài kiểm sau này rẻ.
  file: `scripts/ci-test-local.test.mjs`
  severity: low
  Đề xuất: wont-fix

Cụm ngoài vùng phủ: cluster: n-a (không đo được — không eval nào khai paths, hoặc dưới ngưỡng cụm).
