# Review findings: bat-lai-dong-bo-tang-dan (round 1)

## Trong hợp đồng

Không có.

## Ngoài hợp đồng — người quyết ở Gate 2

Các lỗi dưới đây nằm ngoài phạm vi đã duyệt ở Cổng Phạm vi và CHƯA qua bác bỏ đối kháng — người quyết, máy không sửa và không chấm thứ máy không được sửa.

- **Lời gọi nhiều bước bị trần từ chối giữa chừng không để lại dòng ai_calls cho các bước đã trả tiền**
  Người dùng thấy gì: Khi một việc gọi model nhiều bước bị chặn giữa chừng vì hết trần tiền, trang Cuộc gọi AI và bản tin không đếm các bước đã trả tiền trước đó. Số cuộc và chi phí theo việc hiện thấp hơn tổng tiền đã tiêu.
  Căn cứ: Chỉ số liệu thống kê bị thiếu khi chạm trần, tổng tiền vẫn đúng và trần không bị vượt, không mất hay lộ dữ liệu.
  file: `agent/src/runtime/loop.ts`
  severity: low
  Đề xuất: known-limits

- **Khối tiền trong bản tin không theo mốc OPS_FACTS_NOW, trái bảo đảm HT68 của cùng hàm**
  Người dùng thấy gì: Hai lần chụp bản tin cho cùng một thời điểm có thể ra số tiền model trong ngày và trong tháng khác nhau nếu giữa đó có lời gọi mới.
  Căn cứ: Lệch nhỏ trên số theo dõi nội bộ, không mất hay lộ dữ liệu, chụp lại lúc không có lời gọi là ra số ổn định.
  file: `pipeline/lib/ai-calls.mjs`
  severity: low
  Đề xuất: known-limits

- **Phép đột biến T32 của anh-tin-cong-khai tìm dòng mã đã bị thay, nên chạy lại --nhom thuan sẽ thoát 1**
  Người dùng thấy gì: Người chạy lại tay bộ thử của tính năng ảnh tin sẽ thấy một mục báo hỏng, và việc chọn đúng model Haiku không còn được chứng minh bằng ca thử ngược.
  Căn cứ: Không ảnh hưởng người dùng hay dữ liệu, hỏng có báo tên rõ ràng và sửa sau rẻ.
  file: `_acceptance/anh-tin-cong-khai/probes/dot-bien.mjs`
  severity: low
  Đề xuất: known-limits

- **Hình 5 (khai quét cả LỚP nhưng bỏ sót phần tử): ca «từng cột của mỗi bảng» lặng lẽ bỏ các bảng không có khoá phía máy thu mà vẫn báo đủ số bảng**
  Người dùng thấy gì: Bài thử chưa kiểm một số bảng danh bạ xem sửa một cột có được gửi lên cloud hay không, dù báo cáo như đã kiểm đủ. Nếu có lỗi ở đó, thông tin dự án hay toà trên cloud có thể cũ tới lượt chép trọn đêm.
  Căn cứ: Chưa thấy lỗi thật, lượt chép trọn 03:00 chép đè nên lệch nếu có chỉ kéo dài trong ngày; người quyết nên cân nhắc vì độ phủ đang được báo quá mức.
  file: `pipeline/sync-cloud-bat-lai-pg.test.mjs`
  severity: medium
  Đề xuất: known-limits

- **Hình 4 (không có đối chứng dương): lọc ca bằng --test-name-pattern mà không kiểm có ca nào khớp, nên 0 ca vẫn xanh**
  Người dùng thấy gì: Nếu sau này ca thử về trần tiền model bị đổi tên hay bỏ qua, phép kiểm vẫn báo đạt và không ai biết phần đó không còn được thử.
  Căn cứ: Hiện các ca vẫn chạy đúng, không ảnh hưởng người dùng hay dữ liệu, sửa sau rẻ.
  file: `_acceptance/tran-chung-tien-model/rang/chay.sh`
  severity: medium
  Đề xuất: known-limits

- **Hình 1 (đo CHỈ DẪN thay vì ĐẦU RA): lệnh cloud-sync-kieu trong ap.md chỉ được so tên lệnh con với chữ trợ giúp, không chạy, không đọc cờ**
  Người dùng thấy gì: Các lệnh điều khiển đồng bộ ghi trong hướng dẫn áp chưa được chạy thử. Nếu một lệnh ghi sai, người trực chỉ phát hiện lúc gõ, ví dụ khi đang mở một bảng bị chặn.
  Căn cứ: Chưa thấy lệnh nào sai, gõ sai thì người trực tra trợ giúp và gõ lại được, không mất hay lộ dữ liệu.
  file: `_acceptance/bat-lai-dong-bo-tang-dan/probes/tai-lieu.mjs`
  severity: medium
  Đề xuất: known-limits

- **Hình 5 (khai «ba dòng mới» nhưng chỉ cấy hai): ma trận dòng nhật ký thiếu phần tử**
  Người dùng thấy gì: Một vài bài thử chỉ thử hai trong ba loại dòng nhật ký mới. Nếu bộ theo dõi đọc nhầm loại còn lại, cảnh báo đồng bộ có thể sai mà bài thử không bắt.
  Căn cứ: Loại dòng còn thiếu đã được thử ở chỗ khác, hậu quả với người dùng gần như không có.
  file: `scripts/cloud-sync-hong.test.mjs`
  severity: low
  Đề xuất: wont-fix

- **Hình 2 (fixture viết tay theo khuôn bộ đọc, không có vòng ghi rồi đọc): các dòng nhật ký mới được gõ lại thay vì do sync-cloud sinh**
  Người dùng thấy gì: Nếu sau này đổi chữ trong nhật ký đồng bộ, bài thử vẫn đạt với chữ cũ và thước theo dõi đồng bộ có thể đọc sai mà không ai được báo.
  Căn cứ: Hiện chữ hai bên khớp nhau, không ảnh hưởng dữ liệu, chỉ rủi ro khi sửa sau này.
  file: `scripts/do-nhip-cloud-sync.test.mjs`
  severity: low
  Đề xuất: known-limits

- **Hình 5 (khai quét mọi vùng mã và địa chỉ nhà cung cấp, chiều đỏ chỉ là ca điểm)**
  Người dùng thấy gì: Nếu ai đó vô tình thu hẹp phạm vi soát, một đường gọi model không qua trần tiền có thể lọt mà bài thử không báo.
  Căn cứ: Hiện phạm vi soát vẫn đủ, không ảnh hưởng người dùng, chỉ rủi ro khi sửa bộ soát về sau và bổ sung rẻ.
  file: `_acceptance/tran-chung-tien-model/rang/soat-ma.test.mjs`
  severity: low
  Đề xuất: known-limits

⚠ Cụm ngoài vùng phủ: 6/9 lỗi rơi vào file không bộ đo nào phủ (agent/src/runtime/loop.ts, pipeline/lib/ai-calls.mjs, _acceptance/anh-tin-cong-khai/probes/dot-bien.mjs, _acceptance/tran-chung-tien-model/rang/chay.sh, _acceptance/bat-lai-dong-bo-tang-dan/probes/tai-lieu.mjs, _acceptance/tran-chung-tien-model/rang/soat-ma.test.mjs) — dừng và quyết: mở rộng hợp đồng hay rút phạm vi.
