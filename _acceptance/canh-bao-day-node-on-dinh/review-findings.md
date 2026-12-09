# Review findings: canh-bao-day-node-on-dinh (vòng 1)

Vòng 1 REJECT vì E6 (AC-6): phép đo đếm chữ của chính assert là «đỏ gọi tên» (xem evidence-report.md, phán GS 09/12). Các mục dưới là phát hiện của lượt kit wf_18e9a4ac-06a.

## Trong hợp đồng

- **cay-node.mjs: kiểm «đỏ gọi tên» luôn qua vì câu đỏ lấy cả chữ trong assert**
  AC: AC-6
  file: `_acceptance/canh-bao-day-node-on-dinh/probes/cay-node.mjs:16`
  severity: medium
  source: bugs
  detail: CAU_TEN = /số phiên bản|không chạy được/ được dò trên toàn bộ khối lỗi TAP của ca hỏng. Khối ấy luôn chứa chữ của chính phép kiểm: assert.match(chu, /số phiên bản/) in ra 'The input did not match the regular expression /số phiên bản/', còn các ca AC-5 in 'thiếu dòng «node: … — HỎNG: không chạy được»' (câu mong đợi, không phải câu cai.mjs in thật). Chạy thật cho thấy vế 'bỏ từ chối' được tính là 'đỏ — The input did not match the regular expression /số phiên bản/', vế 'kiem bỏ xem node' được tính là 'đỏ — thiếu dòng «…HỎNG: không chạy được»'. Vì thế với mọi ca AC-2, AC-3, AC-5, nhánh 'ĐỎ KHÔNG TÊN' không thể bật: lỗi nào làm các ca này đỏ (crash, sai mã thoát, sai đường) cũng thành 'đỏ gọi tên'. Phép đo E6 không phân biệt được 'đỏ vì đúng lỗi' với 'đỏ vì lỗi bất kỳ'. Commit a195026a7 nói đã sửa ('thông điệp assert không gợi sẵn chữ') nhưng regex và câu mong đợi trong thông điệp assert vẫn mang hai cụm chữ này.
  rationale: AC-6 đòi cấy lỗi thì câu đỏ gọi tên; phép đo coi chữ của chính test in lại là gọi tên nên không chứng minh được AC-6.

- **Hình dạng 1 (đo chỉ dẫn thay vì đầu ra): probe cấy lỗi chấm «đỏ gọi tên» bằng chính chữ kỳ vọng của test bị in lại**
  AC: AC-6
  file: `_acceptance/canh-bao-day-node-on-dinh/probes/cay-node.mjs:106`
  severity: high
  source: measurement
  detail: Dòng 106 coi một vế là «đỏ gọi tên» khi BẤT KỲ dòng nào trong khối lỗi TAP khớp CAU_TEN = /số phiên bản|không chạy được/. Khối lỗi ấy có cả thông điệp assert do test tự viết: `assert.match(chu, /số phiên bản/)` (node-on-dinh.test.mjs dòng 196, 251), `assert.match(chu, /không chạy được/)` (dòng 261, 274), và thông điệp `thiếu dòng «${cauMong(node)}»` (dòng 355, chứa sẵn «HỎNG: không chạy được» / «mang số phiên bản»). Khi chạy probe, hai trong năm vế được tính là gọi tên đúng theo kiểu này: «vế bỏ từ chối: đỏ — The input did not match the regular expression /số phiên bản/» (chữ khớp là regex của test được in lại, không phải câu cai.mjs in ra) và «vế kiem bỏ xem node: đỏ — thiếu dòng «node: … — HỎNG: không chạy được»» (chữ khớp là khuôn kỳ vọng). Dòng «5/5 vế đỏ gọi tên» của AC-6 vì thế không chứng minh câu đỏ đến từ kết quả của phép đo. Vế nào làm một assert.match ấy đỏ cũng qua, dù sản phẩm không in chữ nào về số phiên bản.
  rationale: Cùng gốc với finding trên: phép đo của AC-6 không phân biệt đỏ vì đúng lỗi với đỏ vì lỗi bất kỳ.

## Ngoài hợp đồng — người quyết ở Gate 2

Các lỗi dưới đây nằm ngoài phạm vi đã duyệt ở Cổng Phạm vi và CHƯA qua bác bỏ đối kháng — người quyết, máy không sửa và không chấm thứ máy không được sửa.

- **Hai tệp test VH15/VH1b nằm ngoài lưới CI, nhưng hồ sơ ghi số đo «từ test AC-1, AC-2 trên CI»**
  Người dùng thấy gì: Sau khi gộp, không có chốt tự động nào bắt lại nếu bộ cài sau này quay về ghi đường node mang số phiên bản. Job cảnh báo có thể lại câm sau một lần nâng node mà không ai biết.
  Căn cứ: Nhẹ vì lỗi chỉ lộ khi có người sửa bộ cài sai về sau, không mất dữ liệu, và có thể thêm chốt hoặc sửa câu mô tả sau mà không tốn nhiều.
  file: `_acceptance/canh-bao-day-node-on-dinh/card.html`
  severity: medium
  Đề xuất: known-limits

- **chonNode nhận đường --node tương đối và ghi nguyên vào ProgramArguments[0] của plist launchd**
  Người dùng thấy gì: Nếu người vận hành gõ đường node tương đối khi cài, job cảnh báo có thể không chạy được lúc launchd nạp mà bước kiểm vẫn báo ổn định.
  Căn cứ: Chỉ xảy ra khi gõ tay đường tương đối, người vận hành tự tránh và cài lại được; sửa sau rẻ.
  file: `scripts/canh-bao-day/cai.mjs`
  severity: medium
  Đề xuất: known-limits

- **launchd-m5.sh: trap INT/TERM chỉ dọn rồi chạy tiếp, nên «trần cứng 15′» và Ctrl-C không dừng script**
  Người dùng thấy gì: Khi bấm dừng giữa chừng, phép thử launchd trên M5 dọn xong nhưng vẫn chạy tiếp đến hết thời gian chờ thay vì dừng ngay.
  Căn cứ: Chỉ làm người chạy phải chờ thêm vài phút trên M5, không mất dữ liệu và không cho kết quả xanh sai.
  file: `_acceptance/canh-bao-day-node-on-dinh/probes/launchd-m5.sh`
  severity: low
  Đề xuất: known-limits

- **chonNode nhận đường node tương đối và ghi thẳng vào plist**
  Người dùng thấy gì: Đường node tương đối có thể lọt vào cấu hình job cảnh báo và khiến job không chạy khi launchd nạp, trong khi bước kiểm vẫn báo ổn.
  Căn cứ: Hiếm gặp, cần gõ tay đường tương đối; người vận hành sửa được bằng cài lại với đường tuyệt đối.
  file: `scripts/canh-bao-day/cai.mjs`
  severity: low
  Đề xuất: known-limits

- **Dạng `--node=<đường>` bị bỏ qua trong im lặng, bộ cài lấy node trên PATH**
  Người dùng thấy gì: Gõ cờ chọn node theo dạng có dấu bằng sẽ bị bỏ qua mà không báo, job cảnh báo có thể chạy bằng node khác với ý người cài.
  Căn cứ: Hậu quả nhẹ: vẫn ra một đường node ổn định chạy được, người cài thấy đường ghi trong kết quả và cài lại dễ dàng.
  file: `scripts/canh-bao-day/cai.mjs`
  severity: low
  Đề xuất: known-limits

- **Hình dạng 1 (đo chỉ dẫn thay vì đầu ra): dòng «0 skip, 0 todo» chỉ quét chữ nguồn ở dòng mở test(), không đọc số skipped của lượt chạy**
  Người dùng thấy gì: Phép kiểm không lùi của bộ cài cũ có thể báo không ca nào bị bỏ qua dù một số ca thật sự bị bỏ trên máy thiếu công cụ đọc plist.
  Căn cứ: Nhẹ vì máy chấm có đủ công cụ nên các ca vẫn chạy; chỉ là phép đo kém chặt, sửa sau rẻ.
  file: `_acceptance/canh-bao-day-node-on-dinh/probes/vh1b-khong-lui.mjs`
  severity: medium
  Đề xuất: known-limits

Cụm ngoài vùng phủ: cluster: n-a (không đo được — không eval nào khai paths, hoặc dưới ngưỡng cụm).
