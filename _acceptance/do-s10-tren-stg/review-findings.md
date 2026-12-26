# Review findings: do-s10-tren-stg (round 2)

## Trong hợp đồng

Không có.

## Ngoài hợp đồng — người quyết ở Gate 2

Các lỗi dưới đây nằm ngoài phạm vi đã duyệt ở Cổng Phạm vi và CHƯA qua bác bỏ đối kháng — người quyết, máy không sửa và không chấm thứ máy không được sửa.

- **Phép cấy sửa thẳng tệp nguồn route.ts đang theo dõi trong git, không có rào khi bị ngắt; trái khuôn đột biến có sẵn của chính ca test**
  Người dùng thấy gì: Nếu lượt tự thử chốt chặn lộ tên nguồn bị ngắt giữa chừng, bản mã cố ý làm lộ tên nguồn thật có thể nằm lại trong bản làm việc và bị lưu nhầm vào kho. Người dùng cổng không bị ảnh hưởng nếu bản đó không được lưu và đưa lên.
  Căn cứ: Chỉ xảy ra khi người chạy tay công cụ thử và bị ngắt đúng lúc, nhưng nếu lọt vào kho thì lộ tên nguồn thật, nên cần ghi rõ để người chạy kiểm lại sau mỗi lần ngắt.
  file: `_acceptance/do-s10-tren-stg/rang/cay-tang-a.mjs`
  severity: medium
  Đề xuất: known-limits

- **E7 không khai chính script nó chạy (rang/e7.sh) trong paths**
  Người dùng thấy gì: Người dùng không thấy gì khác. Về sau nếu phép kiểm này bị sửa nhẹ đi, hồ sơ có thể không báo rằng bằng chứng cũ cần chấm lại.
  Căn cứ: Không lộ hay mất dữ liệu, chỉ là rủi ro về độ tin cậy của bằng chứng khi có người sửa phép kiểm sau này, và bổ sung sau rất rẻ.
  file: `_acceptance/do-s10-tren-stg/evals.yaml`
  severity: low
  Đề xuất: known-limits

- **cay-tang-a.mjs cấy lỗi thẳng vào route.ts thật; tiến trình bị ngắt giữa lượt cấy thì bản lộ real_name nằm lại trong cây**
  Người dùng thấy gì: Nếu công cụ tự thử bị ngắt giữa chừng, bản mã làm lộ tên nguồn thật có thể còn lại trong bản làm việc và bị lưu nhầm; lượt chạy sau cũng không nói rõ là tệp đang ở trạng thái đó.
  Căn cứ: Công cụ chỉ chạy tay nên khó gặp, nhưng hậu quả nếu lưu nhầm là lộ tên nguồn thật, đáng ghi lại thành hạn chế đã biết.
  file: `_acceptance/do-s10-tren-stg/rang/cay-tang-a.mjs`
  severity: low
  Đề xuất: known-limits

- **Hình dạng 4 (assertion không ghim thông điệp): chiều đỏ của cay-tang-a.mjs nhận mọi lý do đỏ của ca AU12-AC-2 làm chứng «cột tầng A bị bắt»**
  Người dùng thấy gì: Công cụ tự thử có thể báo là đã bắt được việc lộ tên nguồn thật trong khi thực ra phép thử đỏ vì một lý do khác. Người đọc hồ sơ có thể tin chốt chặn mạnh hơn mức đã được chứng minh.
  Căn cứ: Chưa có bằng chứng nào cho thấy tên nguồn đã lộ hay lượt đã chạy đỏ sai lý do, nên đây là hạn chế của bằng chứng, siết lại sau được với chi phí thấp.
  file: `_acceptance/do-s10-tren-stg/rang/cay-tang-a.mjs`
  severity: medium
  Đề xuất: known-limits

- **Hình dạng 5 (tuyên quét lớp, tập phần tử tự khép vào mẫu): FR1-AC-5 «mọi mã trừ S10» thiếu S07**
  Người dùng thấy gì: Trên bộ dữ liệu mẫu, một nguồn đang đo không được so trước và sau thay đổi; nó chỉ được so khi phép kiểm chạy trên dữ liệu thật. Nếu độ tươi của nguồn đó đổi ngoài ý muốn, bộ mẫu một mình sẽ không báo.
  Căn cứ: Thay đổi chỉ nhắm vào S10, nguồn còn thiếu vẫn được so trên dữ liệu thật khi có, và hạn chế này đã được ghi sổ từ trước.
  file: `scripts/check-freshness.test.mjs`
  severity: low
  Đề xuất: known-limits

- **Hình dạng 2 (fixture viết tay theo khuôn bên đọc): bản thu S10 trong ca «qua bộ nạp thật» không rút từ bộ thu thật và đã lệch khuôn của nó**
  Người dùng thấy gì: Phép kiểm dùng một bản thu viết tay, khác với bản bộ thu thật tạo ra. Nếu bộ thu đổi cách ghi lượt không có căn, phép kiểm vẫn xanh và không cảnh báo trước.
  Căn cứ: Không ảnh hưởng ngay tới số người dùng thấy, bộ thu nằm ngoài phạm vi sửa của việc này, và hạn chế đã được ghi sổ.
  file: `scripts/check-freshness.test.mjs`
  severity: low
  Đề xuất: known-limits

⚠ Cụm ngoài vùng phủ: 4/6 lỗi rơi vào file không bộ đo nào phủ (_acceptance/do-s10-tren-stg/rang/cay-tang-a.mjs, _acceptance/do-s10-tren-stg/evals.yaml) — dừng và quyết: mở rộng hợp đồng hay rút phạm vi.
