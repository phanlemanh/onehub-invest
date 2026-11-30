## Trong hợp đồng

- **Thiếu DATABASE_URL thì điều kiện model-hong bị tắt lặng lẽ, không có WARN**
  file: `scripts/canh-bao-day.mjs:79`
  severity: medium
  AC: AC-10
  source: conventions
  detail: `const doc = docAiCalls === undefined && process.env.DATABASE_URL ? ... : docAiCalls;`: khi biến môi trường vắng (thường gặp dưới launchd nếu plist không khai EnvironmentVariables), doc là undefined, aiCalls = null, và xet bỏ qua model-hong mà không đẩy 'ai_calls' vào tinHieu.vang. Vì vậy không có dòng WARN nào. Như vậy trái AC-10 (nguồn vắng thì phải WARN gọi tên nguồn) và lệch pattern sẵn có: scripts/check-freshness.mjs và pipeline/push-ops-facts.mjs đều rơi về `postgres://oneinvest:oneinvest@localhost:5433/oneinvest` khi DATABASE_URL vắng.

- **model-hong bị tắt im lặng khi không có DATABASE_URL (đúng tình huống chạy dưới launchd)**
  file: `scripts/canh-bao-day.mjs:79`
  severity: high
  AC: AC-10
  source: bugs
  detail: `doc` chỉ được dựng khi `process.env.DATABASE_URL` có giá trị; nếu không có thì `docAiCalls` là undefined, `docTinHieu` bỏ qua khối ai_calls và KHÔNG đẩy 'ai_calls' vào `vang`. Kết quả: không có dòng WARN nào và `model-hong` không bao giờ được xét. Plist launchd trong pipeline/cron/ không đặt DATABASE_URL, và script không nạp .env. Các script cùng loại (check-freshness.mjs:67, bao-cao-ngay.mjs:280) đều rơi về `postgres://oneinvest:oneinvest@localhost:5433/oneinvest`. Như vậy ở lượt chạy thật, điều kiện model-hong chết lặng, trái AC-10 («hỏng thì không im lặng», «DB không nghe → WARN gọi tên ai_calls»). Test AC-10 không bắt được vì luôn truyền `docAiCalls` tường minh.

- **Nguồn vắng hay không đọc được thì issue đang mở bị ĐÓNG như «đã hồi»**
  file: `scripts/lib/canh-bao/so-viec.mjs:35`
  severity: medium
  AC: AC-1
  source: bugs
  detail: Khi một nguồn vắng (log heartbeat mất hay bị xoay, cloud-sync.log vắng, DB ai_calls không nghe → aiCalls=null), `xet` không đưa khoá tương ứng vào `doMap`. `lapViec` coi mọi khoá trong trạng thái cũ mà không có trong `doMap` là đã hồi: sau 2 lượt nó phát việc `dong` với `trang_thai: 'hoi'`. Dòng WARN ở canh-bao-day.mjs:81 nói «bỏ qua điều kiện dựa trên nó», nhưng thực tế điều kiện đang đỏ bị đóng như đã hồi. Ví dụ: model-hong đang mở mà DB rơi thì sau 10′ có issue báo «đã hồi — đóng» giả, dù không có dữ liệu chứng minh đã hồi. Với s03 cũng vậy: log heartbeat không đọc được là issue S03 tự đóng.

- **Log heartbeat vắng hoặc đuôi không có dòng up thì dòng L6 cũ bao lâu cũng mở s03 giả**
  file: `scripts/lib/canh-bao/dieu-kien.mjs:57`
  severity: medium
  AC: AC-10
  source: bugs
  detail: Điều kiện L6 là `luc && (!up || luc > up)` và không có giới hạn tuổi. `l6.a/b/d` là dòng L6 cuối cùng trong alerts log; log thật hiện có 16 dòng [a|b|d], dòng [d] mới nhất là 26/11. Nếu log heartbeat vắng (doc trả null) hay vừa bị xoay hoặc cắt, nên đuôi 2 MB không có dòng `up` (log pipe 53 MB, đuôi 2 MB chỉ phủ khoảng 18 giờ), thì `upCuoi=null` và mọi dòng L6 cũ cũng làm s03 đỏ, mở issue giả. Điều này trái AC-10 («nguồn vắng → không mở issue giả»). Test AC-10 chỉ thử khi alerts log rỗng.

- **Hình dạng 4 (âm-tính-một-mình, không đối chứng dương): E8 tuan-khoe đạt khi không tìm thấy dòng AUTH FAIL [S02] nào**
  file: `scripts/canh-bao-day/acceptance.mjs:179`
  severity: high
  AC: AC-8
  source: measurement
  detail: Dòng 179-186: tập chuẩn `af` đọc lại từ bản chép `nguon.jobLogs[0]`. Bản chép này dựng ở dòng 103-110 từ `that.jobLogs`, tức đúng danh sách `timLogJob` của bộ đẩy đang bị kiểm. Khi `af` rỗng, harness chỉ in «không có dòng AUTH FAIL [S02] trong khoảng» rồi vẫn KẾT: đạt. AC-8 lại khai Given «gồm log job S02 có dòng AUTH FAIL [S02] mỗi đêm» và hứa «phải thấy cảnh báo S02». Nếu bộ đẩy bỏ sót log job S02 (plist lệch, StandardErrorPath khác), cả chuẩn lẫn kết quả cùng rỗng nên phép đo xanh câm. Thiếu một đối chứng dương độc lập với bộ đọc: phải đòi có ≥1 dòng AUTH FAIL [S02] trong khoảng, không có thì hỏng.

- **Hình dạng 3 (assert «có mặt» thay cho QUAN HỆ): AC-7 không đo «đóng ở lượt đầu luật hồi thoả» và «nhắc ở mỗi mốc 6 giờ»**
  file: `scripts/canh-bao-day/acceptance.mjs:166`
  severity: medium
  AC: AC-7
  source: measurement
  detail: Dòng 166-167 chỉ kiểm có một việc `dong` cho s03 (`if (!dong) hong.push(...)`). Lời hứa AC-7 / E7 là một quan hệ: đóng ở lượt ĐẦU TIÊN mà luật hồi hai lượt liền thoả sau dòng up đầu. Giờ đóng không được so với `upTrong[0]` (dòng up này chỉ được in ở dòng 159), và `lyDoDong` (dòng 145-149) chỉ in ra, không assert. Phần nhắc ở dòng 169-171 chỉ so SỐ lượng (`nhac.length === floor((dong-mo)/6h)`), không so giờ từng lần nhắc với mo + k·6h. Bộ đẩy đóng muộn hàng giờ, hoặc nhắc lệch mốc mà đủ số lần, vẫn đạt. Ngoài ra dòng 173 chỉ in «issue khác: khoá mở lúc …», không in dòng log nguồn như E7 hứa.

- **Hình dạng 5 (tuyên lớp, chỉ có điểm-case): AC-5 hứa «mỗi ca thoát 3, 0 lời gọi ghi», nhưng đầu-cuối chỉ có một ca với tên viết tay**
  file: `scripts/canh-bao-day.test.mjs:228`
  severity: medium
  AC: AC-5
  source: measurement
  detail: E5 hứa: tên nguồn lấy từ sổ nguồn và bốn dạng định danh tài khoản → mỗi ca thoát 3, sổ gh giả 0 lời gọi ghi. Bốn dạng ở dòng 228 chỉ được thử ở mức đơn vị `soat([{ t: tk }], entries).chan.length > 0`. Ca này không chạy qua `chayLuot`, không kiểm mã thoát hay sổ gh, cũng không ghim mã chặn tương ứng. Ca đầu-cuối duy nhất (dòng 234) dùng entry viết tay `{ code: "S99", realName: "Kênh" }`, được chọn cho khớp chữ «Kênh S03 đứt» mà bộ soạn sinh ra. Như vậy nó vừa trái lời «không viết tay» của AC-5, vừa là fixture nặn theo đầu ra. Tên thật từ `docEntries(ROOT)` chỉ được thử với `entries[0]` ở mức `soat`. Thiếu ma trận đầu-cuối (tên sổ nguồn + 4 dạng) với số assert bằng số phần tử.

- **Hình dạng 5 (tuyên lớp, chỉ có điểm-case): AC-1 hứa «mỗi điều kiện một ca hồi», job-fail không có ca hồi**
  file: `scripts/canh-bao-day.test.mjs:128`
  severity: medium
  AC: AC-1
  source: measurement
  detail: E1 hứa «mỗi điều kiện một ca hồi». Test có ca hồi cho s03 (dòng 111), model-hong (dòng 123-124), l5b-db (dòng 127) và auth-fail (dòng 135). Riêng job-fail chỉ có ca mở (dòng 128-132, luôn `okSau: false`): không ca nào cho `okSau: true` → hồi, cũng không ca nào cho nhánh `dangMo.has(khoa)` giữ đỏ ở `dieu-kien.mjs`. Không có ma trận điều kiện × {mở, không mở, hồi} viết trước, chỉ có điểm-case rải rác, nên điều kiện thiếu ca hồi không bị phát hiện.

## Ngoài hợp đồng — người quyết ở Gate 2

Các lỗi dưới đây nằm ngoài phạm vi đã duyệt ở Cổng Phạm vi và CHƯA qua bác bỏ đối kháng — người quyết, máy không sửa và không chấm thứ máy không được sửa.

- **Thiếu thư mục state/ thì lượt nào cũng thoát 0 và báo 'lượt trước còn chạy', không cảnh báo nào được gửi**
  Người dùng thấy gì: Trên máy mới chưa có thư mục lưu trạng thái, bộ báo động chạy mà không gửi cảnh báo nào và cũng không báo lỗi, nên sự cố có thể không ai biết.
  Căn cứ: Chỉ xảy ra trên máy mới hay worktree mới, dễ sửa sớm và nên sửa trước khi cài lịch chạy thật, nhưng hậu quả là cảnh báo câm nên không nên bỏ qua.
  file: `scripts/canh-bao-day.mjs`
  severity: medium
  Đề xuất: new-contract

- **Mất hoặc hỏng tệp trạng thái thì issue đang mở không bao giờ được đóng khi điều kiện đã hồi**
  Người dùng thấy gì: Nếu tệp trạng thái cục bộ bị mất đúng lúc sự cố đã qua, một thẻ cảnh báo có thể nằm mở mãi trên GitHub cho tới khi ai đó đóng tay.
  Căn cứ: Hiếm gặp và hậu quả nhẹ vì chỉ là thẻ thừa người dùng đóng tay được, không mất dữ liệu.
  file: `scripts/lib/canh-bao/so-viec.mjs`
  severity: medium
  Đề xuất: known-limits

- **Bộ soát tầng A lấy tên nguồn từ seed migration, không dùng docSourceNameEntries như design và các đường ra khác**
  Người dùng thấy gì: Bộ kiểm tên nguồn thật trước khi gửi ra ngoài yếu hơn bộ kiểm chuẩn của hệ thống, có thể bỏ sót một số tên nguồn chỉ có trong sổ nguồn trên máy.
  Căn cứ: Nội dung gửi đi là khuôn đóng nên khả năng rò thực tế thấp, nhưng nên ghi rõ để khỏi tưởng bộ kiểm này mạnh bằng bộ chuẩn.
  file: `scripts/lib/canh-bao/soat.mjs`
  severity: medium
  Đề xuất: known-limits

- **Thẻ Cổng và chú thích mã còn ngưỡng facts 45′ và «một tuần log» cũ sau lời sửa của Mạnh (120′, 24/11→30/11)**
  Người dùng thấy gì: Thẻ trình ký còn ghi con số cũ nên người ký có thể đọc nhầm ngưỡng cảnh báo, và khi log quá dài thì lỗi đẩy số liệu có thể tự coi như đã ổn.
  Căn cứ: Sửa chữ trên thẻ rẻ và nên làm trước khi ký, còn phần log dài chỉ ảnh hưởng khi lỗi kéo dài hàng chục ngày.
  file: `_acceptance/canh-bao-day-toi-nguoi/card-plain.json`
  severity: low
  Đề xuất: known-limits

- **facts-cu im lặng khi đuôi 2 MB của cloud-sync.log không còn lần đẩy thành công nào**
  Người dùng thấy gì: Nếu việc đẩy số liệu hỏng liên tục rất lâu hoặc log vừa bị cắt, cảnh báo số liệu cũ có thể không báo hoặc tự đóng.
  Căn cứ: Chỉ xảy ra khi lỗi kéo dài hàng chục ngày hoặc sau khi log bị xoay, và các cảnh báo khác vẫn bắt được sự cố lớn.
  file: `scripts/lib/canh-bao/doc-nguon.mjs`
  severity: medium
  Đề xuất: known-limits

- **Khoá lượt: catch nuốt mọi lỗi openSync thành «lượt trước còn chạy», thoát 0; xoá khoá trước khi mở «wx» làm mất tác dụng loại trừ**
  Người dùng thấy gì: Khoá chống chạy chồng không đáng tin, và một lỗi lạ khi mở khoá bị hiểu thành lượt trước còn chạy nên bộ báo động có thể im lặng.
  Căn cứ: Chạy chồng ít xảy ra với lịch 5 phút, còn lỗi nuốt im thì nên sửa cùng việc thư mục trạng thái.
  file: `scripts/canh-bao-day.mjs`
  severity: low
  Đề xuất: new-contract

- **Issue mồ côi không bao giờ đóng khi mất tệp trạng thái lúc điều kiện đã hồi**
  Người dùng thấy gì: Mất tệp trạng thái đúng lúc sự cố qua thì thẻ cảnh báo nằm mở mãi cho tới khi đóng tay.
  Căn cứ: Hiếm và nhẹ, người dùng đóng tay được ngay, không mất dữ liệu.
  file: `scripts/lib/canh-bao/so-viec.mjs`
  severity: low
  Đề xuất: known-limits

- **job-fail: luật giữ-tới-khi-ok là mã chết, issue sẽ đóng sau 10′ dù job chưa hồi (hiện chưa chạy vì JOB_BAT rỗng)**
  Người dùng thấy gì: Khi sau này bật báo lỗi cho từng job, thẻ cảnh báo có thể tự đóng quá sớm dù job chưa chạy lại được.
  Căn cứ: Hiện chưa có job nào được bật nên chưa ảnh hưởng ai, chỉ cần ghi lại để sửa cùng lúc bật job đầu tiên.
  file: `scripts/lib/canh-bao/dieu-kien.mjs`
  severity: low
  Đề xuất: known-limits

- **Hình dạng 2 (fixture viết tay đúng khuôn bên đọc): AC-6 tự viết danh sách log job và dòng AUTH FAIL, không đi qua writer**
  Người dùng thấy gì: Nếu bộ thu đổi cách ghi dòng lỗi đăng nhập, bài kiểm vẫn xanh trong khi báo động thật không còn nhận ra dòng đó.
  Căn cứ: Rủi ro chỉ có khi bộ thu đổi chữ, và phát hiện được khi tuần khoẻ phát lại log thật.
  file: `scripts/canh-bao-day.test.mjs`
  severity: medium
  Đề xuất: known-limits

- **Hình dạng 5 (tuyên lớp, chỉ có điểm-case): kiểm tĩnh import chỉ bắt dạng `import … from` một dòng, chiều đỏ chỉ có spawn**
  Người dùng thấy gì: Bài kiểm chặn việc gọi công cụ ngoài còn lỗ hổng, nên về sau có thể có người nạp thêm thứ không được phép mà bài kiểm không báo.
  Căn cứ: Hiện chưa có vi phạm thật và mã chỉ đổi qua duyệt, nên rủi ro thấp.
  file: `scripts/canh-bao-day.test.mjs`
  severity: low
  Đề xuất: known-limits

- **Hình dạng 1 (đo chỉ dẫn thay vì đầu ra): test «ngưỡng là bản duy nhất» chỉ đọc giá trị hằng**
  Người dùng thấy gì: Bài kiểm không chứng minh được rằng mọi nơi đều dùng chung một bảng ngưỡng, nên có thể có chỗ ghi cứng con số mà không ai biết.
  Căn cứ: Ca biên đã đo hành vi thật tại ngưỡng nên hậu quả nhỏ, sửa không đáng công.
  file: `scripts/canh-bao-day.test.mjs`
  severity: low
  Đề xuất: wont-fix

Cụm ngoài vùng phủ: cluster: n-a (không đo được — không eval nào khai paths, hoặc dưới ngưỡng cụm).
