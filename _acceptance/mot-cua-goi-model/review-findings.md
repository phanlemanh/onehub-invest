# Review findings: mot-cua-goi-model (round 1)

## Trong hợp đồng

- **moCuaAgent không nghe 'error' trên tt.stdin: tiến trình cửa chết giữa hai lời làm EPIPE và sập tiến trình gọi** — `pipeline/lib/cua-agent.mjs:71` · low · AC: AC-5
  `goi` chỉ xét `chet`, mà `chet` chỉ được đặt trong handler 'close'/'error' của ChildProcess. Ca dễ xảy ra: con trả xong dòng của lời N rồi chết. Bên gọi nhận dòng đó trước sự kiện 'close' (nhapLat/bench gọi tiếp ngay ở microtask), nên `tt.stdin.write` đi vào ống đã đóng và socket stdin phát 'error' EPIPE. Không có listener nào nên Node ném uncaught exception và tiến trình sập. Lối xử lý đã thiết kế (lời trả lop 'chet' → LoiCua chet → `JOB FAIL [label-nhap-ghep] cua-chet`, khối finally in số đã chi) bị bỏ qua. Cách sửa: thêm `tt.stdin.on('error', e => ketThuc(e.message))`.

## Ngoài hợp đồng — người quyết ở Gate 2

Các lỗi dưới đây nằm ngoài phạm vi đã duyệt ở Cổng Phạm vi và CHƯA qua bác bỏ đối kháng — người quyết, máy không sửa và không chấm thứ máy không được sửa.

- **cua-dong không soát max_tokens từng dòng vào, trong khi cờ --max-tokens thì có soát**
  Người dùng thấy gì: Nếu có mã nội bộ gửi giới hạn độ dài trả lời là số âm hay số lẻ, cửa gọi model vẫn nhận và phép kiểm trần tiền có thể tính sai. Thực tế lời gọi sẽ bị nhà cung cấp từ chối nên không mất tiền, chỉ để lại một dòng lỗi trong sổ.
  Căn cứ: Chỉ xảy ra khi chính mã nội bộ gửi giá trị sai, hậu quả nhẹ vì lời gọi bị từ chối trước khi tính tiền, người dùng không thấy gì.
  file: `agent/src/runtime/cua-dong.ts`
  severity: low
  Đề xuất: known-limits

- **bench-extraction ghi 'pass' kèm F1 sai khi lượt llm dừng giữa chừng (het-tien/het-tran/khoa/chet)**
  Người dùng thấy gì: Khi lượt đo chất lượng trích xuất bị dừng giữa chừng vì hết tiền hay hết trần, trang Ops vẫn hiện kết quả đạt với điểm thấp giả, không báo lượt đo bị cắt. Người xem có thể hiểu nhầm chất lượng trích xuất đang kém.
  Căn cứ: Số liệu hiển thị sai nhưng chỉ ở lượt đo thủ công cho nội bộ, không mất dữ liệu, chạy lại lượt đo là có số đúng.
  file: `pipeline/scripts/bench-extraction.mjs`
  severity: medium
  Đề xuất: known-limits

- **Lỗi ghi sổ ai_calls của đường nháp/bench nay bị nuốt hoàn toàn, không còn dòng WARN**
  Người dùng thấy gì: Nếu sổ ghi lời gọi model bị hỏng hay trỏ nhầm cơ sở dữ liệu, các lời gọi vẫn tốn tiền nhưng sổ trống và không có cảnh báo nào hiện ra. Người vận hành chỉ phát hiện khi đối chiếu sổ.
  Căn cứ: Không mất dữ liệu sản phẩm và hợp đồng đã ghi nhận hành vi này, nhưng khoản chi không có dấu vết có thể bị bỏ sót lâu.
  file: `agent/src/runtime/loop.ts`
  severity: low
  Đề xuất: known-limits

- **Hình dạng 5 — tuyên quét LỚP 13 chữ cấm nhưng đối chứng chỉ có một điểm-case (sale_offer); mục «toà» thực tế không bắt được**
  Người dùng thấy gì: Bộ kiểm tra việc cửa gọi model không lẫn chữ nghiệp vụ bất động sản có thể bỏ sót một vài chữ như «toà». Nếu có chữ lọt vào, sẽ không ai được báo.
  Căn cứ: Chưa có chữ cấm nào được chứng minh đang lọt, ảnh hưởng chỉ là độ tin của một phép kiểm nội bộ, sửa sau vẫn rẻ.
  file: `_acceptance/mot-cua-goi-model/probes/rao.mjs`
  severity: medium
  Đề xuất: known-limits

- **Hình dạng 2 — chiều đỏ của VNG-AC-1 dùng giá trị viết tay, không đi qua bên ghi (tacTuCua) nên không chứng minh phép đo nhạy với đột biến**
  Người dùng thấy gì: Một ca kiểm tra việc giới hạn độ dài trả lời của bước nháp nhãn có thể vẫn báo xanh dù phần mã thật bỏ qua giới hạn. Lỗi như vậy sẽ không bị bắt sớm.
  Căn cứ: Chỉ làm yếu một lưới kiểm tra, vế xuôi của phép đo vẫn đo mã thật nên rủi ro thấp và không ảnh hưởng người dùng.
  file: `pipeline/scripts/label-nhap-ghep-dang.test.mjs`
  severity: low
  Đề xuất: known-limits

## Chưa adversarial-verify (refuter chết)

Cụm ngoài vùng phủ: cluster: n-a (không đo được — không eval nào khai paths, hoặc dưới ngưỡng cụm).
