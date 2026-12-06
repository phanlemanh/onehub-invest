# Review findings: canh-bao-day-kho-rieng-nhan (round 3)

## Trong hợp đồng

## Ngoài hợp đồng — người quyết ở Gate 2

Các lỗi dưới đây nằm ngoài phạm vi đã duyệt ở Cổng Phạm vi và CHƯA qua bác bỏ đối kháng — người quyết, máy không sửa và không chấm thứ máy không được sửa.

- **Thẻ cổng và trang bằng chứng mâu thuẫn; s4-args.json đã commit vẫn là bản lượt 2, cũ so với evals.yaml**
  Người dùng thấy gì: Người ký đọc thẻ cổng thấy «chưa ký được» còn trang bằng chứng thì như đã sẵn sàng, nên có thể hiểu sai tình trạng. Tính năng cảnh báo cho người dùng không bị ảnh hưởng.
  Căn cứ: Chỉ làm người ký bối rối ở bước duyệt, không mất hay lộ dữ liệu, và sửa lại hồ sơ bất cứ lúc nào cũng rẻ.
  file: `_acceptance/canh-bao-day-kho-rieng-nhan/s4-args.json`
  severity: medium
  Đề xuất: known-limits

- **Lý do carry-forward của E5 sai: phần thay đổi có chạm paths của E5**
  Người dùng thấy gì: Trang bằng chứng ghi lý do sai cho một kết quả kiểm vẫn đạt, nên người đọc có thể nghi ngờ hồ sơ không cần thiết. Không ảnh hưởng gì tới người dùng cuối.
  Căn cứ: Kết quả thật vẫn đạt và có bằng chứng đúng ở chỗ khác, chỉ là lời ghi chú lệch, nên sửa sau cũng không hại.
  file: `_acceptance/canh-bao-day-kho-rieng-nhan/evidence-page.html`
  severity: medium
  Đề xuất: known-limits

- **E3 và E4 không khai paths tới fixtures mà test đọc, nên đổi fixture không làm mất carry-forward**
  Người dùng thấy gì: Nếu sau này ai đó sửa dữ liệu mẫu của phép thử, vài phép kiểm có thể không tự chạy lại và vẫn báo đạt theo kết quả cũ. Hiện chưa có lỗi nào xảy ra với người dùng.
  Căn cứ: Chỉ rủi ro cho các lần sửa về sau, không ảnh hưởng bản đang ship, và chạy lại tay bất cứ lúc nào là biết ngay.
  file: `_acceptance/canh-bao-day-kho-rieng-nhan/evals.yaml`
  severity: low
  Đề xuất: known-limits

- **E7 ghi «baseline: red» không có căn cứ cho một suite hồi quy**
  Người dùng thấy gì: Trang bằng chứng khẳng định một phép kiểm từng đỏ trước khi sửa, dù thực tế chưa ai đo. Người đọc có thể tin nhãn này quá mức, nhưng người dùng không bị ảnh hưởng.
  Căn cứ: Chỉ là chú thích thừa trong hồ sơ, không mất dữ liệu; đo thật mất cả tiếng nên chi phí sửa vượt xa hậu quả.
  file: `_acceptance/canh-bao-day-kho-rieng-nhan/evidence-page.html`
  severity: low
  Đề xuất: wont-fix

- **Hình dạng 4 (khẳng định âm một mình, không có đối chứng dương): E7 gắn AC-1 nhưng suite pipeline_that không chạy dòng mã nào nhánh này đổi (r2 · tệp đã đổi)**
  Người dùng thấy gì: Phép kiểm 'không làm hỏng bộ test dữ liệu thật' cho tính năng cảnh báo này thực ra không chạm tới mã cảnh báo, nên nó luôn xanh và không chứng minh thêm điều gì. Việc gửi cảnh báo về đúng kho vẫn được các phép kiểm khác bảo vệ, nên người dùng không bị ảnh hưởng.
  Căn cứ: Hậu quả nhẹ: chỉ làm một phép kiểm phụ kém giá trị chứ không làm cảnh báo gửi sai chỗ, các phép kiểm chính vẫn đứng, và ghi lại như một hạn chế đã biết thì rẻ hơn sửa.
  file: `_acceptance/canh-bao-day-kho-rieng-nhan/evals.yaml`
  severity: low
  Đề xuất: known-limits

- **Phép cấm kho điều phối chỉ so đúng chuỗi owner/repo; --kho không được kiểm khuôn ở biên vào (r1)**
  Người dùng thấy gì: Nếu người vận hành gõ tên kho điều phối dưới dạng địa chỉ đầy đủ, công cụ không chặn ngay mà vẫn hỏi thử kho điều phối rồi báo lỗi gửi. Token chỉ có quyền trên kho nhận nên không ghi được gì vào kho điều phối.
  Căn cứ: Hậu quả nhẹ: chỉ xảy ra khi người vận hành tự gõ sai tên kho, không lộ hay mất dữ liệu, token cũng không đủ quyền để ghi nên không gây hại.
  file: `scripts/lib/canh-bao/gui.mjs`
  severity: low
  Đề xuất: known-limits

- **Hình dạng 2 — fixture viết tay đúng khuôn bên đọc: 200/201/204/403/404.txt dựng tay theo đúng regex của docMaHttp, rồi ca «khuôn fixture» dùng chính docMaHttp đọc lại (r1)**
  Người dùng thấy gì: Phép thử quyền chưa từng được đo với trường hợp thành công thật của công cụ GitHub, nên kết quả «ĐẠT» dựa vào mẫu dựng tay. Bước kiểm thật trên máy thu sau khi ký sẽ cho thấy khuôn thật.
  Căn cứ: Rủi ro thấp: hồ sơ áp có chạy kiểm quyền thật trên máy thu, nên nếu khuôn lệch thì lộ ra ngay lúc cài và người vận hành chạy lại được, không mất dữ liệu.
  file: `scripts/canh-bao-day/kho-nhan.test.mjs`
  severity: low
  Đề xuất: known-limits

## Chưa adversarial-verify (refuter chết)

⚠ Cụm ngoài vùng phủ: 4/4 lỗi rơi vào file không bộ đo nào phủ (_acceptance/canh-bao-day-kho-rieng-nhan/s4-args.json, _acceptance/canh-bao-day-kho-rieng-nhan/evidence-page.html, _acceptance/canh-bao-day-kho-rieng-nhan/evals.yaml) — dừng và quyết: mở rộng hợp đồng hay rút phạm vi.
