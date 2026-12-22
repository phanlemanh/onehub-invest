# Review findings: don-bao-dong-gia (round 3)

## Trong hợp đồng

- **Số lượt launchd về lại đúng bằng mốc cũ thì lượt đỏ bị bỏ qua, không WARN** — `scripts/lib/canh-bao/job.mjs:121` · low · AC: AC-1
  ketCuc chỉ coi là có lượt mới khi doc.xong > xongCu, hoặc doc.xong < xongCu và > 0. Khi launchd đặt lại bộ đếm (khởi động lại máy, nạp lại plist) rồi job chạy tới đúng số cũ trước lần đọc kế, doc.xong === xongCu nên trả null. Mã thoát đổi so với lần trước cũng không được xét. Đã chạy thử qua xetJob với job smoke (ngưỡng 1): lần đọc đầu runs=1 mã 0, lần sau runs=1 mã 1. Kết quả: do rỗng, warn rỗng, lien vẫn 0, trong khi tomTat đọc được «mã 1». Điều kiện xảy ra: bộ đẩy không ghi được mốc 0 ở giữa. Hai ca có thể: nạp lại plist rồi chạy ngay trong 5 phút; hoặc gh lỗi hay mất mạng sau khi máy khởi động lại, vì canh-bao-day.mjs trả mã 4 trước khi gọi xetJob và ghi trạng thái. Nhiều job ngày hay tuần đang ở runs=1 trong launchctl-2112.json, nên dễ trùng số. Với job tuần, lỗi thật im tới lượt kế; chiều ngược lại, một lượt xanh không được nhận và issue còn mở. Cách sửa: khi xong bằng nhau mà mã thoát hay trạng thái bị dừng khác lần đã lưu (st.ma, st.biDung) thì coi là kết cục mới. Cách này không bắt được ca trùng cả số lượt lẫn mã, muốn đủ thì lưu thêm giờ khởi động máy. Ma trận E1 không có ô này.

## Ngoài hợp đồng — người quyết ở Gate 2

Các lỗi dưới đây nằm ngoài phạm vi đã duyệt ở Cổng Phạm vi và CHƯA qua bác bỏ đối kháng — người quyết, máy không sửa và không chấm thứ máy không được sửa.

- **Test trong suite chung phụ thuộc nhật ký sống và launchd của máy thu**
  Người dùng thấy gì: Khi nhật ký cũ trên máy thu bị xoay hay cắt, bước kiểm tự động của những việc khác có thể báo đỏ dù không ai đổi gì. Cảnh báo job hỏng không bị ảnh hưởng.
  Căn cứ: Không mất hay lộ dữ liệu và hôm nay vẫn đạt, nhưng về sau có thể chặn nhầm các việc khác nên cần ghi lại để người gặp biết nguyên do.
  file: `scripts/canh-bao-job.test.mjs`
  severity: medium
  Đề xuất: known-limits

- **Khuôn dòng do cloud-sync.sh và zalo-import-daily.sh in ra không được eval hay test nào của VH5 canh**
  Người dùng thấy gì: Nếu sau này ai đổi chữ trong nhật ký của job đồng bộ hay job nạp, việc nhận ra lỗi khoá dữ liệu và lỗi chỉ do model có thể sai mà không bước kiểm nào báo.
  Căn cứ: Chưa gây hại gì lúc này và không đụng dữ liệu; rủi ro chỉ đến khi có người sửa hai job đó.
  file: `_acceptance/don-bao-dong-gia/evals.yaml`
  severity: low
  Đề xuất: known-limits

- **Nhật ký bộ đẩy vẫn in «job chưa bật cảnh báo (chờ VH5)» cho job mà VH5 đã bật**
  Người dùng thấy gì: Khi job hỏng, người vận hành mở nhật ký sẽ thấy dòng nói job này chưa bật cảnh báo, trong khi thực tế đã bật và vẫn báo. Dễ hiểu nhầm là không ai được báo.
  Căn cứ: Chỉ gây nhầm khi đọc nhật ký, cảnh báo vẫn tới người, tài liệu vận hành đã dặn bỏ qua và sửa sau rất rẻ.
  file: `scripts/lib/canh-bao/dieu-kien.mjs`
  severity: low
  Đề xuất: known-limits

- **Hình dạng 2 (fixture viết tay đúng khuôn bên đọc): 21 gói «nhắc» của AC-8 tự gõ `job`, không đi qua lapViec, nên bỏ mã thoát khỏi gói nhắc thật mà test vẫn xanh**
  Người dùng thấy gì: Hiện lời nhắc vẫn đủ thông tin, nhưng nếu sau này lời nhắc mất mã lỗi, số lần hỏng hay giờ bắt đầu thì bước kiểm tự động không phát hiện.
  Căn cứ: Người dùng chưa gặp gì, không mất hay lộ dữ liệu; đây là chỗ kiểm còn mỏng, bổ sung sau được với chi phí thấp.
  file: `scripts/canh-bao-job.test.mjs`
  severity: medium
  Đề xuất: known-limits

- **Hình dạng 2 (fixture viết tay đúng khuôn bên đọc): ca «mất tệp trạng thái» gõ sẵn `dieuKien`, nên khối gieo khoá VH5 trong canh-bao-day.mjs không được đo**
  Người dùng thấy gì: Nếu sau này phần khôi phục sau khi mất ghi nhớ bị hỏng, cảnh báo đang mở sẽ không tự đóng dù job đã chạy lại bình thường, và bước kiểm tự động không báo.
  Căn cứ: Hiện chưa có lỗi nào được chỉ ra; hậu quả nếu xảy ra là một cảnh báo treo mà người xem đóng tay được, bổ sung kiểm sau không tốn nhiều.
  file: `scripts/canh-bao-job.test.mjs`
  severity: medium
  Đề xuất: known-limits

Cụm ngoài vùng phủ: cluster: n-a (không đo được — không eval nào khai paths, hoặc dưới ngưỡng cụm).
