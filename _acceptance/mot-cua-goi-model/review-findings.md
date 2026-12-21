# Review findings: mot-cua-goi-model (vòng 2)

## Trong hợp đồng

- **Hình dạng 3 — bộ soát --kiem chỉ kiểm chuỗi «+cay-ban» vắng mặt trong nhanh_sha, không kiểm quan hệ giữa sha bản sau và cây đang chấm** — `_acceptance/mot-cua-goi-model/probes/so-truoc-sau.mjs:121` · medium · AC: AC-10
  AC-10 hứa so bản main với bản NHÁNH. moc_sha được so bằng với MOC_SHA, nhưng nhanh_sha chỉ qua `String(nhap.nhanh_sha).includes("+cay-ban")` (dòng 121 và 146): sha nào, kể cả sha bịa hay sha ngoài nhánh, cũng qua. Lệch đã có thật: hai tệp thô ghi nhanh_sha d3a01ede5, còn pipeline/lib/cua-agent.mjs đổi sau đó ở 737e7654e (`git diff --stat d3a01ede5 HEAD -- pipeline agent`: cua-agent.mjs +3 dòng), mà E10 vẫn in «đạt». `paths` của E10 cũng chỉ gồm evidence và probe nên đổi mã cửa không làm eval này cũ. Phép soát cần so mã của các tệp chuyển ở nhanh_sha với cây đang kiểm.

## Ngoài hợp đồng — người quyết ở Gate 2

Các lỗi dưới đây nằm ngoài phạm vi đã duyệt ở Cổng Phạm vi và CHƯA qua bác bỏ đối kháng — người quyết, máy không sửa và không chấm thứ máy không được sửa.

- **bench-extraction ghi 'pass' kèm F1 sai khi lượt llm dừng sớm (het-tien, het-tran, khoa, cau-hinh, chet)**
  Người dùng thấy gì: Khi lượt đo chất lượng trích xuất bị dừng giữa chừng vì hết tiền hay hết trần, trang Ops vẫn hiện một điểm số rất thấp như thể đó là kết quả đo thật. Người xem có thể hiểu nhầm chất lượng đang kém.
  Căn cứ: Chỉ ảnh hưởng một con số hiển thị trên trang nội bộ của vận hành, không mất dữ liệu, chạy đo lại là có số đúng, và chỉ xảy ra khi lượt đo bị dừng sớm.
  file: `pipeline/scripts/bench-extraction.mjs`
  severity: medium
  Đề xuất: known-limits

- **cua-dong không kiểm max_tokens và kieu_ra của từng dòng vào, dù đây là ranh giới tiến trình và cờ --max-tokens thì có kiểm**
  Người dùng thấy gì: Nếu một lần gọi model gửi số trần sai hoặc gõ sai kiểu đầu ra, cửa gọi model lặng lẽ bỏ qua việc kiểm trần tiền hoặc kiểm đầu ra. Hiện chưa có chỗ nào gửi giá trị sai như vậy.
  Căn cứ: Chưa có ca hỏng thật vì các nơi gọi hiện nay đều gửi đúng, và hậu quả tối đa là một lời gọi tốn thêm chút tiền ngoài trần dự tính.
  file: `agent/src/runtime/cua-dong.ts`
  severity: low
  Đề xuất: known-limits

- **Ghi sổ ai_calls hỏng không còn cảnh báo nào sau khi nháp PL35 chuyển sang cửa**
  Người dùng thấy gì: Nếu sổ ghi các lời gọi model bị hỏng hay thiếu bảng, việc nháp vẫn chạy và vẫn tốn tiền nhưng không ai được báo, sổ chi phí sẽ trống mà không có dấu hiệu nào.
  Căn cứ: Không mất dữ liệu nghiệp vụ và việc nháp vẫn cho kết quả đúng, chỉ mất dấu vết chi phí, và chỉ xảy ra khi cấu hình DB sai.
  file: `agent/src/runtime/loop.ts`
  severity: low
  Đề xuất: known-limits

- **Chữ bài hay chữ model trả về có U+2028/U+2029 làm lời gọi qua cửa treo mãi, không lỗi, không hết giờ**
  Người dùng thấy gì: Một bài rao có chứa ký tự ngắt dòng đặc biệt có thể làm cả lượt nháp hoặc đo đứng im vô hạn, không báo lỗi và vẫn giữ kết nối cơ sở dữ liệu. Người vận hành chỉ thấy lượt chạy không bao giờ kết thúc.
  Căn cứ: Hậu quả nặng vì treo im lặng và có thể chặn cả lượt chạy đêm, dù người vận hành tự dừng và chạy lại được; chưa biết có bao nhiêu bài chứa ký tự này, và sửa sau không đắt.
  file: `pipeline/lib/cua-agent.mjs`
  severity: high
  Đề xuất: new-contract

- **bench-extraction ghi status 'pass' kèm F1 thấp giả khi lượt llm dừng giữa chừng**
  Người dùng thấy gì: Khi lượt đo bị dừng giữa chừng vì trần tiền, kết quả vẫn được ghi là đạt với điểm thấp giả và trang Ops hiện số đó như số đo thật.
  Căn cứ: Chỉ làm lệch một con số trên trang nội bộ, không mất dữ liệu, đo lại là có số đúng.
  file: `pipeline/scripts/bench-extraction.mjs`
  severity: medium
  Đề xuất: known-limits

- **Ghi sổ ai_calls hỏng thì đường nháp và bench không còn cảnh báo nào**
  Người dùng thấy gì: Khi sổ chi phí gọi model không ghi được, việc nháp và đo vẫn chạy và tốn tiền nhưng không có cảnh báo nào, nên người vận hành không biết sổ đang trống.
  Căn cứ: Chỉ mất dấu vết chi phí, không ảnh hưởng kết quả nghiệp vụ, và chỉ xảy ra khi cấu hình DB sai.
  file: `agent/src/runtime/loop.ts`
  severity: low
  Đề xuất: known-limits

- **Hình dạng 5 — tuyên quét LỚP 13 chữ cấm nhưng đối chứng chỉ cấy một điểm-case (sale_offer); mục «toà» không bao giờ bắt được**
  Người dùng thấy gì: Bộ kiểm tra rằng cửa gọi model không lẫn từ ngữ bất động sản không bắt được từ «toà», nên nếu ai chép từ này vào cửa thì kiểm tra vẫn báo đạt.
  Căn cứ: Mã hiện tại không vi phạm, chỉ là lưới an toàn có lỗ; không ảnh hưởng người dùng cuối và bổ sung ca thử sau rất rẻ.
  file: `_acceptance/mot-cua-goi-model/probes/rao.mjs`
  severity: medium
  Đề xuất: known-limits

- **Hình dạng 5 — AC-8 tuyên bench dừng ở LỚP năm lỗi nhưng phép đo chỉ có điểm-case het-tien**
  Người dùng thấy gì: Bài kiểm tra việc đo chất lượng có dừng khi hết tiền chỉ thử một trong năm tình huống lỗi, nên nếu bốn tình huống kia hỏng thì kiểm tra vẫn xanh.
  Căn cứ: Chỉ là lưới kiểm tra thiếu, không làm sai kết quả cho người dùng, và thêm ca thử sau rất rẻ.
  file: `_acceptance/mot-cua-goi-model/probes/bench-cua.mjs`
  severity: medium
  Đề xuất: known-limits

- **Hình dạng 3 — BT9-E1 chỉ assert khoá «model» có mặt trong thân gửi, không assert giá trị model khớp cấu hình**
  Người dùng thấy gì: Bài kiểm tra chỉ xác nhận có gửi trường model, không xác nhận đúng tên model theo cấu hình, nên gửi nhầm model thì bài này vẫn xanh.
  Căn cứ: Một bài kiểm tra khác đã so tên model, nên rủi ro thật rất thấp và bổ sung dễ.
  file: `agent/tests/cua-mot-loi.test.ts`
  severity: low
  Đề xuất: known-limits

- **Hình dạng 2 — chiều đỏ của VNG-AC-1 dùng giá trị viết tay, không đi qua bên ghi tacTuCua**
  Người dùng thấy gì: Một ca kiểm tra được ghi là bắt lỗi khi trần token bị đổi, nhưng thực ra dùng số viết tay nên không chứng minh được nó bắt lỗi thật.
  Căn cứ: Chỉ làm yếu lưới kiểm tra, không ảnh hưởng người dùng, và sửa sau rẻ.
  file: `pipeline/scripts/label-nhap-ghep-dang.test.mjs`
  severity: low
  Đề xuất: known-limits

- **Hình dạng 2 — fixture dòng trả của cửa viết tay với loi_ra luôn null, khuôn mà cửa thật không bao giờ ghi cho đầu ra hỏng**
  Người dùng thấy gì: Dữ liệu giả dùng trong bài kiểm tra không giống dòng trả thật của cửa khi đầu ra hỏng, nên sau này khi mã bắt đầu đọc trường đó, bài kiểm tra sẽ không phát hiện được lỗi.
  Căn cứ: Hiện chưa gây sai kết quả nào, chỉ là rủi ro về sau, và chỉnh dữ liệu thử rất rẻ.
  file: `pipeline/scripts/label-nhap-ghep-dang.test.mjs`
  severity: low
  Đề xuất: known-limits

- **Hình dạng 5 — BT9-E5 tuyên «bảng đủ dạng» nhưng thiếu nhánh content_filter và không ghim số phần tử**
  Người dùng thấy gì: Bảng kiểm tra các dạng đầu ra bị model từ chối thiếu một biến thể, nên nếu biến thể đó hỏng thì bài kiểm tra vẫn xanh.
  Căn cứ: Chỉ là lưới kiểm tra thiếu một ca, không ảnh hưởng người dùng và thêm ca thử sau rất rẻ.
  file: `agent/tests/cua-mot-loi.test.ts`
  severity: low
  Đề xuất: known-limits

Cụm ngoài vùng phủ: cluster: n-a (không đo được — không eval nào khai paths, hoặc dưới ngưỡng cụm).
