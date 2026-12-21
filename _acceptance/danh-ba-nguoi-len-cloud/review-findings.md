# Review findings: danh-ba-nguoi-len-cloud (round 2)

## Trong hợp đồng

## Ngoài hợp đồng — người quyết ở Gate 2

Các lỗi dưới đây nằm ngoài phạm vi đã duyệt ở Cổng Phạm vi và CHƯA qua bác bỏ đối kháng — người quyết, máy không sửa và không chấm thứ máy không được sửa.

- **Ảnh chứng E10 trên kho công khai có tên, SĐT, mã tài khoản thật của người bán, không che**
  Người dùng thấy gì: Ảnh chứng đã đưa lên kho công khai có hiện tên và số điện thoại thật của người bán. Những thông tin này vốn được phép công khai nên không lộ dữ liệu cấm, nhưng khác với lệ che trước đây.
  Căn cứ: Hậu quả nhẹ vì tên và số người bán đã được phép công khai, ảnh đã lên nhánh thì không viết lại lịch sử, chỉ cần ghi vào sổ.
  file: `_acceptance/danh-ba-nguoi-len-cloud/evidence/E10-step1.png`
  severity: low
  Đề xuất: known-limits

- **Áp bước 2 (DDL cloud) mà chưa áp bước 3 (quyền sync_swap) làm hỏng mọi lượt sync, và lời riêng của bước 4 không chặn được gì**
  Người dùng thấy gì: Nếu người vận hành áp tạo bảng trên cloud mà chưa cấp quyền kế tiếp, các lượt đồng bộ tự chạy sẽ báo lỗi và mọi dữ liệu khác cũng ngừng cập nhật cho đến khi cấp quyền. Lời riêng cho bước ghi dữ liệu lần đầu cũng không thực sự chặn được việc tự chép.
  Căn cứ: Lỗi chỉ xảy ra khi áp sai thứ tự, tự hết khi cấp đủ quyền và không mất dữ liệu, nhưng làm đồng bộ đứng tạm nên cần ghi rõ trong hướng dẫn áp là áp liền hai bước.
  file: `_acceptance/danh-ba-nguoi-len-cloud/ap.md`
  severity: medium
  Đề xuất: known-limits

- **Trên cloud, bí danh tên mới nhất bị che về NULL thì danh sách hiện «không tên» dù người đó còn tên hợp lệ cũ hơn**
  Người dùng thấy gì: Trên bản cloud, một số người sẽ hiện ô Tên để trống trong danh sách dù họ còn tên hợp lệ khác trong chuỗi tên cũ. Ở máy thu thì không bị.
  Căn cứ: Chỉ ảnh hưởng hiển thị cho ít dòng có tên mới nhất mang tên nguồn thật, không mất dữ liệu, mở hồ sơ vẫn xem được và sửa sau rẻ.
  file: `app/src/lib/ops/people.ts`
  severity: low
  Đề xuất: known-limits

- **Hình dạng 1 (đo chỉ dẫn thay vì đầu ra): rào «mọi CREATE TABLE của thước E7 nằm trong lược đồ tạm» chỉ grep mã nguồn .mjs, bỏ sót tệp DDL mà thước thật sự chạy**
  Người dùng thấy gì: Kiểm tra bảo vệ cho công cụ đo thử có thể báo xanh dù công cụ vẫn có thể tạo hay sửa bảng ngoài vùng thử, nên chưa chứng minh được là nó không đụng vào DB dùng chung.
  Căn cứ: Chỉ là lưới an toàn cho công cụ đo chạy trên bản chép, không ảnh hưởng người dùng cuối, và thực tế công cụ đặt vùng thử riêng nên rủi ro thấp.
  file: `pipeline/scripts/do-danh-ba-nguoi-cloud.test.mjs`
  severity: medium
  Đề xuất: known-limits

- **Hình dạng 2 (fixture viết tay đúng khuôn bên đọc): khuôn cloud C của E6 do test tự viết lại bước sync, offer_registry_link dựng tay 4 cột đúng hình mà people-nguon.ts đọc**
  Người dùng thấy gì: Bài kiểm tra trước khi áp dựng dữ liệu mẫu theo đúng hình mà trang đọc, nên chưa chứng minh được dữ liệu thật mà đồng bộ đưa lên cloud khớp với trang. Chỉ đến khi đo sau áp mới biết chắc.
  Căn cứ: Rủi ro được chặn bởi bước đo hai phía sau khi áp lên cloud, nếu lệch thì trang chỉ hiện thiếu và tải lại hoặc sửa sau được, không mất hay lộ dữ liệu.
  file: `app/tests/danh-ba-nguoi-len-cloud.test.tsx`
  severity: medium
  Đề xuất: known-limits

⚠ Cụm ngoài vùng phủ: 2/5 lỗi rơi vào file không bộ đo nào phủ (_acceptance/danh-ba-nguoi-len-cloud/evidence/E10-step1.png, pipeline/scripts/do-danh-ba-nguoi-cloud.test.mjs) — dừng và quyết: mở rộng hợp đồng hay rút phạm vi.
