# Review findings: va-goc-bo-hen-khoi-dong-lai (round 1)

## Trong hợp đồng

- **queryZaloSession kết luận «mất phiên» sai khi lượt hỏi khác đang đăng nhập lại (đã tái hiện)** — `collector/openclaw/hoi-phien-s03-extension.patch:776` · medium · AC: AC-2
  Đầu lượt hai của vòng hỏi, nhánh `if (!apiByProfile.has(profile)) { if (daDangNhapLuotNay) { ghiDongPhien("not-linked", "tu-choi"); return "not-linked"; } ... }` chỉ xem apiByProfile, không xem apiInitByProfile. Kịch bản: lượt A tự đăng nhập api1 rồi hỏi, câu trả lời về muộn. Lượt B hỏi trên api1, bị từ chối có mã, gọi invalidateApi và đang đăng nhập api2 (apiByProfile trống, apiInitByProfile có promise). Đúng lúc đó A nhận từ chối: api hiện tại khác apiHoi nên A `continue`, sang lượt hai thấy bộ nhớ trống và daDangNhapLuotNay = true, trả ngay not-linked. Việc này trái chú thích ở dòng 825-827 của chính bản vá («đợi khóa đăng nhập nếu lượt khác đang đăng nhập ... kể cả khi lượt này vừa tự đăng nhập»).  Đã tái hiện trên bản dựng tạm từ hai tệp vá, thêm một ca vào zalo-js.session-query.test.ts (như ca R nhưng login của api2 còn treo khi A xong): A = "not-linked", B = "linked", kèm dòng nhật ký «phiên S03: mất phiên, loại tu-choi». 18 ca có sẵn vẫn xanh. Ca R và ca «chong» trong mat-phien.test.ts chỉ thử lúc api2 đã đăng nhập xong nên không thấy.  Hậu quả: nếu A là lượt hỏi của bước mở kênh, gateway (server-channels.ts) gọi skipAccount với linked=false, và channel-health-policy coi linked=false là «unmanaged/healthy» nên bộ tự kiểm không mở lại. Kênh nằm chết dù phiên còn dùng được, đúng lỗi vòng này phải vá. Nếu A là lượt sức khoẻ thì nhật ký có dòng «mất phiên» sai. Điều kiện xảy ra hẹp: hai lượt hỏi chồng nhau và api vừa đăng nhập bị từ chối.

## Ngoài hợp đồng — người quyết ở Gate 2

Các lỗi dưới đây nằm ngoài phạm vi đã duyệt ở Cổng Phạm vi và CHƯA qua bác bỏ đối kháng — người quyết, máy không sửa và không chấm thứ máy không được sửa.

- **Điều kiện lùi trong ap.md trái luật phán lùi: bộ canh không «ok» là bảo lùi, trong khi runtime-map buộc dừng và không bật lại**
  Người dùng thấy gì: Khi có sự cố sau cài, hướng dẫn có thể khiến người vận hành lùi bản rồi bật lại hệ thống đúng lúc luật an toàn yêu cầu dừng hẳn và gọi Mạnh. Trợ lý tự động có thể tiếp tục chạy trong tình huống nguy cơ gửi tin vào nhóm.
  Căn cứ: Hậu quả nặng vì chạm an toàn gửi tin nhóm, nên cần được xem là việc riêng và đọc trước lần cài thật, không nên coi là hạn chế chấp nhận được.
  file: `_acceptance/va-goc-bo-hen-khoi-dong-lai/ap.md`
  severity: high
  Đề xuất: new-contract

- **ap.md bỏ các bước kiểm an toàn trước khi khởi động lại và thiếu vế «agent 0 turn» sau khi cài**
  Người dùng thấy gì: Khởi động lại mà không kiểm trước có thể làm một lượt trợ lý còn dở được chạy tiếp. Sau cài, người vận hành cũng không được nhắc xác nhận rằng trợ lý vẫn không tự làm gì.
  Căn cứ: Chạm an toàn gửi tin nhóm, khó đảo ngược nếu xảy ra, nên đáng được xử lý riêng trước lần cài thật.
  file: `_acceptance/va-goc-bo-hen-khoi-dong-lai/ap.md`
  severity: medium
  Đề xuất: new-contract

- **cai.sh ghi là kiểm «còn hai cờ hook» nhưng lệnh được gọi không kiểm cờ nào**
  Người dùng thấy gì: Bản cài thiếu lớp chặn vẫn có thể được đưa vào máy thật dù hồ sơ nói đã kiểm. Khi đó bộ canh sẽ tắt hệ thống nhận tin và kênh ngừng thu bài.
  Căn cứ: Bản vá hiện tại ít khả năng gây ra, nhưng hồ sơ khai một bước kiểm an toàn không có thật, người quyết dễ tin nhầm.
  file: `_acceptance/va-goc-bo-hen-khoi-dong-lai/cai.sh`
  severity: medium
  Đề xuất: new-contract

- **Lệnh cài chạy từ worktree nhánh ZCode, không từ main đã gộp, và không kiểm sha**
  Người dùng thấy gì: Lúc cài, máy thật có thể nhận một bản vá đang sửa dở hoặc chưa được duyệt mà không bước nào phát hiện.
  Căn cứ: Hậu quả có thể nặng vì đưa mã chưa nghiệm thu vào kênh đang chạy, nên cần xem xét trước lần cài thật.
  file: `_acceptance/va-goc-bo-hen-khoi-dong-lai/cai.sh`
  severity: medium
  Đề xuất: new-contract

- **Khung giờ cài đề xuất trùng khung cấm chạy build của làn thu**
  Người dùng thấy gì: Nếu cài vào giờ được đề xuất, việc dựng bản mới có thể giành tài nguyên với lượt thu tin buổi sáng.
  Căn cứ: Hậu quả nhẹ và tránh được vì giờ cài do người quyết ngay lúc làm.
  file: `_acceptance/va-goc-bo-hen-khoi-dong-lai/ap.md`
  severity: low
  Đề xuất: known-limits

- **Runbook và runtime-map không ghi bản vá thứ hai; build lại theo tài liệu hiện có sẽ làm mất VHZ3**
  Người dùng thấy gì: Người dựng lại theo tài liệu cũ sẽ vô tình bỏ mất bản sửa này, và kênh lại có thể nằm chết sau khi mạng chớp mà không ai được báo là bản sửa đã mất.
  Căn cứ: Không lộ hay mất dữ liệu ngay, nhưng lỗi cũ có thể quay lại âm thầm; bổ sung tài liệu thì rẻ, người ký nên biết hạn chế này.
  file: `collector/openclaw/hoi-phien-s03-extension.patch`
  severity: low
  Đề xuất: known-limits

- **Chú thích trong bản vá nói «không tắt kết nối» ngay trên lời gọi có tắt kết nối**
  Người dùng thấy gì: Người dùng không thấy khác biệt gì; chỉ người sửa mã sau này có thể hiểu nhầm.
  Căn cứ: Không ảnh hưởng hành vi, trong khi đụng lại bản vá phải dựng và chấm lại.
  file: `collector/openclaw/hoi-phien-s03-extension.patch`
  severity: low
  Đề xuất: wont-fix

- **cai.sh bước 1.1 nói kiểm «còn hai cờ hook» nhưng không kiểm, vẫn thay dist**
  Người dùng thấy gì: Một bản thiếu lớp chặn vẫn được cài lên máy thật, sau đó bộ canh tắt hệ thống nhận tin và kênh ngừng thu bài.
  Căn cứ: Chạm lớp an toàn và trái với điều hồ sơ đã khai, dù bản vá hiện tại khó gây ra.
  file: `_acceptance/va-goc-bo-hen-khoi-dong-lai/cai.sh`
  severity: medium
  Đề xuất: new-contract

- **trang-thai.sh bỏ mã thoát và không soát đầu ra của `openclaw status` dạng chữ: lệnh hỏng vẫn ra «cùng kết luận»**
  Người dùng thấy gì: Nếu lệnh xem trạng thái hỏng sau bản sửa, bài kiểm vẫn có thể báo đạt và người vận hành chỉ phát hiện khi dùng thật.
  Căn cứ: Chưa thấy hỏng thật và không mất dữ liệu; chỉ là độ tin cậy của bài kiểm.
  file: `collector/openclaw/tests/hoi-phien/trang-thai.sh`
  severity: low
  Đề xuất: known-limits

- **paths của E3 và E6 thiếu tệp mà phép đo đọc trực tiếp: bằng chứng không bị coi là cũ khi các tệp ấy đổi**
  Người dùng thấy gì: Sau này nếu bộ canh hay bước kiểm liên quan thay đổi, bằng chứng cũ vẫn được coi là còn đúng dù có thể không còn đúng.
  Căn cứ: Không ảnh hưởng người dùng ngay, chỉ xảy ra khi có thay đổi về sau.
  file: `_acceptance/va-goc-bo-hen-khoi-dong-lai/evals.yaml`
  severity: low
  Đề xuất: known-limits

- **Hình dạng 4 (âm tính một mình): vế «dòng phiên không chen vào JSON» của AC-3 xanh dù bản vá thế nào, vì lệnh JSON không hề hỏi phiên**
  Người dùng thấy gì: Lời hứa dòng ghi nhật ký không làm hỏng kết quả máy đọc chưa được kiểm chứng thật; nếu sai, công cụ đọc trạng thái có thể lỗi.
  Căn cứ: Theo mô tả các lệnh này hiện không hỏi phiên nên rủi ro thấp, không mất dữ liệu.
  file: `collector/openclaw/tests/hoi-phien/trang-thai.sh`
  severity: medium
  Đề xuất: known-limits

- **Hình dạng 4 (âm tính một mình): vế «bộ canh cùng kết luận» chỉ so a = z, không ghim giá trị và không có đối chứng dương**
  Người dùng thấy gì: Bài kiểm chưa chứng minh được bộ canh vẫn nhận ra lúc kênh mất nối sau bản sửa.
  Căn cứ: Chưa thấy lỗi thật; theo mô tả đầu vào của phần này không phụ thuộc bản sửa nên rủi ro thấp.
  file: `collector/openclaw/tests/hoi-phien/trang-thai.sh`
  severity: medium
  Đề xuất: known-limits

- **Hình dạng 2 (fixture viết tay đúng khuôn bên đọc): bản phá «in nguyên câu lỗi» của E3 do khung đo tự nối cookie vào mảng nhật ký, không phải plugin in câu lỗi**
  Người dùng thấy gì: Nếu sau này nhật ký vô tình ghi nguyên câu lỗi có dữ liệu đăng nhập, bài kiểm có thể không bắt được ở một số dạng lỗi.
  Căn cứ: Hiện chưa thấy lộ dữ liệu; rủi ro nằm ở việc sửa mã về sau và nhật ký chỉ ở máy thu.
  file: `collector/openclaw/tests/hoi-phien/khung.ts`
  severity: medium
  Đề xuất: known-limits

- **Hình dạng 5 (tuyên quét lớp, thiếu ô ma trận): kho phiên đọc lỗi × kết nối đang sống không có ca nào**
  Người dùng thấy gì: Trường hợp kho đăng nhập đọc lỗi một nhịp trong khi kênh đang nghe tin chưa được thử, nên chưa chắc kênh không bị ngắt khi đó.
  Căn cứ: Chưa thấy lỗi thật và ca này chưa từng xảy ra trên máy thật; người ký nên biết đây là chỗ chưa được kiểm của một lời hứa chính.
  file: `collector/openclaw/tests/hoi-phien/tu-noi-lai.test.ts`
  severity: medium
  Đề xuất: known-limits

- **Hình dạng 2 (fixture viết tay đúng khuôn bên đọc): ca đơn vị D và O «quá 12 giây» tự ném sẵn đúng câu mà bộ phân loại so, không có lượt quá giờ nào**
  Người dùng thấy gì: Nếu mã đổi về sau, dòng nhật ký có thể ghi sai loại lỗi khi hỏi quá lâu mà bài kiểm không báo.
  Căn cứ: Chỉ ảnh hưởng nhãn chẩn đoán khi có sửa đổi tương lai, kênh vẫn tự nối lại.
  file: `collector/openclaw/hoi-phien-s03-extension.patch`
  severity: low
  Đề xuất: wont-fix

- **Hình dạng 3 (đo tổng số trong khi lời hứa là quan hệ): «bộ test có sẵn không kém bản trước» so tổng ca đạt đã cộng cả ca mới của bản vá**
  Người dùng thấy gì: Nếu một số bài kiểm cũ bị bỏ qua, kết quả vẫn có thể báo đạt và lỗi ở chức năng cũ lọt qua.
  Căn cứ: Chưa thấy ca cũ nào mất; chỉ là độ chặt của bài kiểm, không ảnh hưởng dữ liệu.
  file: `collector/openclaw/tests/hoi-phien/dem.mjs`
  severity: low
  Đề xuất: known-limits

- **Hình dạng 4 (âm tính một mình): «nhật ký thật 0 dòng của lượt thử» đếm bằng đường thư mục tạm, không chứng rằng dòng của lượt thử có mang chuỗi ấy**
  Người dùng thấy gì: Câu khẳng định diễn tập không để lại dấu vết trong nhật ký thật chưa được chứng minh chắc chắn.
  Căn cứ: Không lộ hay mất dữ liệu, chỉ có thể làm nhiễu nhật ký nếu xảy ra.
  file: `collector/openclaw/tests/hoi-phien/dien-tap.sh`
  severity: low
  Đề xuất: known-limits

Cụm ngoài vùng phủ: cluster: n-a (không đo được — không eval nào khai paths, hoặc dưới ngưỡng cụm).
