# Review findings: data-api-du-an-cho-inventory (round 3)

## Trong hợp đồng

Không có.

## Ngoài hợp đồng — người quyết ở Gate 2

Các lỗi dưới đây nằm ngoài phạm vi đã duyệt ở Cổng Phạm vi và CHƯA qua bác bỏ đối kháng — người quyết, máy không sửa và không chấm thứ máy không được sửa.

- **E12 đọc docs/plan/lo-trinh.json nhưng không khai tệp này trong paths**
  Người dùng thấy gì: Người dùng chưa thấy gì khác. Khi lộ trình có thêm mã việc kiểu mới, kết quả «đạt» cũ của phần kiểm tài liệu vẫn được giữ dù chưa được đo lại, và bước kiểm tự động có thể báo đỏ bất ngờ.
  Căn cứ: Không lộ hay mất dữ liệu, chỉ ảnh hưởng độ tươi của bằng chứng nội bộ; nếu xảy ra thì bước kiểm tự động báo đỏ nên vẫn nhìn thấy được.
  file: `_acceptance/data-api-du-an-cho-inventory/evals.yaml`
  severity: low
  Đề xuất: known-limits

- **Hình dạng 5 — tuyên quét LỚP «ngày chốt, mã quyết định, mục ROADMAP» nhưng mẫu chỉ có điểm-case «lời dd/mm»**
  Người dùng thấy gì: Tài liệu công khai hiện sạch. Nhưng về sau nếu ai viết thêm ngày chốt hay mã quyết định nội bộ vào đó, bước kiểm tự động sẽ không chặn và đối tác có thể đọc thấy.
  Căn cứ: Hiện không có ghi chú nội bộ nào lọt ra; nếu lọt về sau thì là chữ nội bộ khó hiểu chứ không phải dữ liệu người dùng, và sửa bổ sung sau rẻ.
  file: `data-api/test/openapi-tai-lieu.test.ts`
  severity: medium
  Đề xuất: known-limits

- **Hình dạng 2 — API giả và docker giả viết tay đúng khuôn chup-ma.mjs đọc, không rút từ data-api thật hay truy vấn thật**
  Người dùng thấy gì: Lệnh kiểm sau khi triển khai mới được thử với máy chủ giả. Nó có thể báo đạt ở bài thử mà chưa chứng minh rằng dịch vụ thật từ chối việc tra bằng mã của nguồn.
  Căn cứ: Không đổi hành vi người dùng gặp và chưa thấy dữ liệu lộ; người triển khai còn đọc kết quả thật của lệnh kiểm khi áp, và giới hạn này đã được khai một phần.
  file: `pipeline/scripts/do-danh-ba-cloud.test.mjs`
  severity: low
  Đề xuất: known-limits

- **Hình dạng 3 — chỉ kiểm hai chuỗi có mặt trong khi lời hứa là QUAN HỆ thứ tự «bảng và dữ liệu đi trước mã»**
  Người dùng thấy gì: Người dùng không thấy gì khác vì lời dặn thứ tự triển khai hiện đang đúng. Chỉ khi ai sửa lời dặn thành sai thì bước kiểm tự động mới có thể không phát hiện.
  Căn cứ: Đây là bài kiểm cho một đoạn ghi chú, hành vi báo chưa sẵn sàng đã được đo thật ở chỗ khác, nên công siết thêm lớn hơn lợi ích.
  file: `pipeline/scripts/do-danh-ba-cloud.test.mjs`
  severity: low
  Đề xuất: wont-fix

- **Cột enum catalog_tier của sổ dự án là text trần, không CHECK, không có trong phép soát DQ từ vựng (r1)**
  Người dùng thấy gì: Danh sách dự án có thể trả cho đối tác một bậc xác nhận thứ ba chưa được công bố trong tài liệu, và không lớp nào chặn lại.
  Căn cứ: Không mất hay lộ dữ liệu; chỉ xảy ra khi danh bạ có dự án mang bậc thứ ba, khi đó bên đối tác có thể không hiểu giá trị và không tự sửa được, còn việc bổ sung về sau không tốn nhiều.
  file: `db/migrations/180_so_du_an_cong_khai.sql`
  severity: medium
  Đề xuất: known-limits

- **mappings.yaml còn khai nguồn cũ cho năm khoá dự án đã chuyển sang đọc từ sổ (migration 180) (r1)**
  Người dùng thấy gì: Người dùng không thấy gì khác; người bảo trì sau này đọc bản khai có thể hiểu sai năm thông tin dự án đang lấy từ đâu.
  Căn cứ: Chỉ là ghi chép nội bộ lỗi thời, không ảnh hưởng dữ liệu trả ra hay lộ thông tin, sửa sau rất rẻ.
  file: `pipeline/mappings.yaml`
  severity: low
  Đề xuất: known-limits

- **updatedSince nhận ngày không có thật và lặng lẽ dời mốc về sau, làm bản sao sót thay đổi (r1 · tệp đã đổi)**
  Người dùng thấy gì: Nếu đối tác tự gõ một ngày không có thật như 31/02 làm mốc lấy phần đổi, hệ thống không báo lỗi mà lấy từ ngày muộn hơn, nên bản sao của họ có thể thiếu vài thay đổi.
  Căn cứ: Cách dùng được hướng dẫn là gửi lại đúng mốc hệ thống đã trả nên hiếm khi gặp, không lộ dữ liệu, đối tác đọc lại trọn danh sách là đủ, sửa sau rẻ.
  file: `data-api/src/routes/projects.ts`
  severity: low
  Đề xuất: known-limits

- **Tên của dòng merged/retired bị đóng băng: trùng một mã nguồn mới thì registry_projects ngừng lên cloud, và cách sửa ghi trong log không có tác dụng (r1)**
  Người dùng thấy gì: Trong một ca hẹp (tên dự án đã gộp hay đã ngừng trùng đúng một mã của nguồn), danh sách dự án đối tác đọc ngừng được cập nhật cho mọi dự án cho tới khi có người sửa tay.
  Căn cứ: Không lộ tên nguồn và dữ liệu cũ vẫn đọc được, điều kiện xảy ra rất hẹp, nhưng đối tác không tự gỡ được và lời nhắc hiện có không giúp người vận hành gỡ.
  file: `pipeline/lam-tuoi-so-du-an.mjs`
  severity: low
  Đề xuất: known-limits

- **kiem-sau.sh nuốt lỗi đọc mã nguồn thử: phép kiểm khoá HMAC bị bỏ qua mà vẫn in «XONG: đạt cả hai phép kiểm», thoát 0 (r1 · tệp đã đổi)**
  Người dùng thấy gì: Khi kiểm sau triển khai, nếu không đọc được dữ liệu thử thì một phép kiểm bị bỏ qua mà kết luận vẫn báo đạt, người vận hành có thể tưởng khoá đã được kiểm.
  Căn cứ: Màn hình vẫn có dòng ghi bỏ qua nhưng dễ bị lướt qua; khoá lệch mà không phát hiện thì khả năng chặn mã nguồn làm đầu vào không hoạt động, trong khi sửa sau rất rẻ nên người ký có thể muốn sửa trước khi triển khai.
  file: `_acceptance/data-api-du-an-cho-inventory/chang-a/kiem-sau.sh`
  severity: low
  Đề xuất: known-limits

- **Tệp DDL cloud ghi sai rằng trước khi có bảng thì /v1/projects «đọc theo câu cũ»; mã mới trả 503 (r1 · tệp đã đổi)**
  Người dùng thấy gì: Người triển khai đọc ghi chú này có thể đưa bản mới lên trước khi tạo bảng, làm đường tìm dự án ngừng phục vụ đối tác.
  Căn cứ: Tờ áp chính vẫn ghi đúng thứ tự và hiện chưa triển khai; hậu quả nếu làm theo ghi chú sai là gián đoạn nhưng không mất dữ liệu, sửa chỉ là đổi một câu.
  file: `docs/ops/cloud-schema-catchup-2026-12-21-so-du-an.sql`
  severity: low
  Đề xuất: known-limits

- **Hình dạng 5 — tuyên quét LỚP «mọi mã việc» nhưng regex chỉ có vài điểm-case: ca khong-ghi-chu-noi-bo xanh trong khi /openapi.json đang mang mã việc CG7 (r1 · tệp đã đổi)**
  Người dùng thấy gì: Tài liệu công khai cho nhà phát triển còn hiện một mã việc nội bộ ở phần mô tả tin rao, và phép tự kiểm không phát hiện được loại này.
  Căn cứ: Không lộ tên nguồn hay dữ liệu người dùng, người đọc chỉ thấy một ký hiệu khó hiểu, sửa sau rẻ.
  file: `data-api/test/openapi-tai-lieu.test.ts`
  severity: high
  Đề xuất: known-limits

- **Hình dạng 2 — fixture viết tay đúng khuôn bên đọc: bản chụp mã đã giao không bao giờ đi từ chup-ma.mjs sang --ma-da-giao / --them-ma (r1 · tệp đã đổi)**
  Người dùng thấy gì: Chưa có phép thử tự động chạy liền từ bước chụp mã dự án đã giao tới bước kiểm, nên nếu hai bước lệch nhau thì chỉ lộ ra lúc triển khai thật.
  Căn cứ: Không ảnh hưởng người dùng ngay, lỗi nếu có sẽ thấy khi chạy các bước triển khai có người theo dõi, bổ sung sau được.
  file: `pipeline/scripts/do-danh-ba-cloud.test.mjs`
  severity: medium
  Đề xuất: known-limits

- **Hình dạng 2 — E6 hứa «sổ đã làm tươi → chép trọn» nhưng sổ và phiên làm tươi đều là SELECT viết tay, không rút từ lamTuoiSoDuAn (r1)**
  Người dùng thấy gì: Phép thử việc đưa sổ dự án lên mạng dùng dữ liệu gõ tay, nên nếu bước lập sổ tạo ra giá trị khác dự kiến thì có thể chỉ phát hiện khi chạy thật.
  Căn cứ: Chưa có lỗi nào được chỉ ra trong hành vi, lượt đưa lên đầu tiên có bước kiểm số sau đó, bổ sung phép thử về sau không tốn nhiều.
  file: `pipeline/sync-cloud-danh-ba.test.mjs`
  severity: medium
  Đề xuất: known-limits

- **Hình dạng 1 — ngưỡng 21600 của bước làm tươi được đo bằng cách grep chữ trong cloud-sync.sh, không đo đối số thật bước ấy nhận (r1)**
  Người dùng thấy gì: Người dùng không thấy gì khác hôm nay; nếu sau này ai gõ sai tham số của bước cập nhật sổ, phép tự kiểm có thể không báo và danh sách dự án đứng yên.
  Căn cứ: Chỉ xảy ra khi có người sửa sai về sau, mỗi lượt hỏng vẫn để lại dòng cảnh báo, không mất dữ liệu nên lợi ích sửa thấp.
  file: `pipeline/lam-tuoi-so-du-an.test.mjs`
  severity: low
  Đề xuất: wont-fix

Cụm ngoài vùng phủ: cluster: n-a (không đo được — không eval nào khai paths, hoặc dưới ngưỡng cụm).
