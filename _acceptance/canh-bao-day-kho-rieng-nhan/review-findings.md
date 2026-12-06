# Review findings: canh-bao-day-kho-rieng-nhan (round 2)

## Trong hợp đồng

(không có)

## Ngoài hợp đồng — người quyết ở Gate 2

Các lỗi dưới đây nằm ngoài phạm vi đã duyệt ở Cổng Phạm vi và CHƯA qua bác bỏ đối kháng — người quyết, máy không sửa và không chấm thứ máy không được sửa.

- **Hình dạng 4 (khẳng định âm một mình, không có đối chứng dương): E7 gắn AC-1 nhưng suite pipeline_that không chạy dòng mã nào nhánh này đổi**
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

Cụm ngoài vùng phủ: cluster: n-a (không đo được — không eval nào khai paths, hoặc dưới ngưỡng cụm).
