# Review findings: khoa-gom-hai-tang (round 3)

## Trong hợp đồng

- **Phép đo đường nối (treo) chỉ kiểm superseded_by khác NULL, không kiểm nó trỏ tới tin còn sống như AC-7 và E7 đòi**
  AC: AC-7
  file: `_acceptance/khoa-gom-hai-tang/probes/gt5-db.mjs:63`
  severity: medium
  source: bugs
  detail: Lệnh `treo` coi một offer_id cũ là có đường nối khi `retired_at != null && superseded_by != null`. Đích của superseded_by không được tra. Trong khi đó AC-7 ghi «superseded_by trỏ tin nhận nhiều bài của nó nhất» và expected của E7 ghi «sống hoặc superseded_by trỏ tin sống». Nếu superseded_by trỏ tới một tin đã nghỉ hoặc không tồn tại, thường gặp nhất sau chuỗi bật rồi tắt hay khi phát lại theo lát, phép đo vẫn in «đạt». Chiều đỏ hiện tại chỉ phá bằng cách đặt NULL nên không bắt được ca này. Cùng vùng đó, duong-noi.sh dòng 185 chỉ in thông tin khi tắt lại, không khẳng định thành phần tin quay về khoá cũ (S5 bằng S1) như AC-7 đòi.
  rationale: AC-7 đòi superseded_by trỏ tin nhận nhiều bài nhất và tắt rồi bật lại không mất đường nối, nhưng phép đo không kiểm đích trỏ tới nên bảo đảm của AC-7 không được chứng minh.

## Ngoài hợp đồng — người quyết ở Gate 2

Các lỗi dưới đây nằm ngoài phạm vi đã duyệt ở Cổng Phạm vi và CHƯA qua bác bỏ đối kháng — người quyết, máy không sửa và không chấm thứ máy không được sửa.

- **E5 expected vẫn ghi 172 tin (12 theo tên, 160 theo viết tắt), trong khi danh sách đóng băng hiện có 117 tin (117 theo tên, 0 theo viết tắt)**
  Người dùng thấy gì: Người ký đọc mô tả kiểm tra sẽ thấy con số 172 tin, trong khi danh sách thật hiện là 117 tin. Chỉ gây hiểu nhầm khi đọc, không làm sai kết quả gom tin.
  Căn cứ: Chỉ lệch chữ ghi chú, không ảnh hưởng dữ liệu hay người dùng, và sửa lại lúc nào cũng được.
  file: `_acceptance/khoa-gom-hai-tang/evals.yaml`
  severity: low
  Đề xuất: known-limits

- **Nhánh AC-8 (dạng bài khác mot_can thì đứng riêng) không có tác dụng trên đường chạy thật: transform-zalo không bao giờ gán pr.dangBai**
  Người dùng thấy gì: Bài thuộc dạng đặc biệt (như rổ hàng) chưa được tách riêng khi chạy thật, vì chưa có bước nào ghi nhãn dạng bài vào dữ liệu đang gom. Hiện chỉ được chặn nhờ bước lọc trước đó.
  Căn cứ: Hợp đồng hiện còn công tắc tắt và chỉ bật sau khi chấm lại, nên chưa ảnh hưởng người dùng; ghi rõ vào hồ sơ áp là đủ.
  file: `pipeline/transform-zalo.mjs`
  severity: low
  Đề xuất: known-limits

- **Gom hai tầng bật: mọi bài chỉ ảnh (GT9) của một người đăng dồn thành MỘT tin, bất kể loại, giá, số phòng**
  Người dùng thấy gì: Khi bật cả gom hai tầng lẫn tin từ bài chỉ có ảnh, các bài ảnh của cùng một người có thể dồn thành một tin, lẫn bán với thuê, giá và số phòng khác nhau. Người xem sẽ thấy tin sai giá hoặc sai loại.
  Căn cứ: Hậu quả nặng vì cho ra tin sai mà không cảnh báo, nhưng chỉ xảy ra khi cả hai công tắc cùng bật, hiện đang tắt, nên cần xử lý trước khi bật.
  file: `pipeline/lib/gom-tin-hai-tang.mjs`
  severity: high
  Đề xuất: new-contract

- **Lỗi truy vấn số tin chạm lát hai-khu-ghep-b bị nuốt, in «?» thay vì báo đỏ**
  Người dùng thấy gì: Nếu việc đếm số tin chạm một khu ghép bị lỗi, báo cáo chạy thử chỉ hiện dấu hỏi chứ không báo đỏ. Người đọc có thể bỏ sót con số này.
  Căn cứ: Chỉ làm mất một con số thống kê khi chạy thử, không đụng dữ liệu thật, và chạy lại là thấy.
  file: `_acceptance/khoa-gom-hai-tang/probes/gt5-chay-thu.mjs`
  severity: low
  Đề xuất: known-limits

- **Hình dạng 1 — ca A3 đo mã nguồn của mau-giu-rieng.mjs bằng grep thay vì đo payload nó xuất ra**
  Người dùng thấy gì: Việc kiểm tra rằng dữ liệu gửi cho model đã che tên nguồn thật mới dựa vào việc đoạn mã có mặt, chưa kiểm nội dung gửi đi. Nếu mã bị sửa lệch, kiểm tra vẫn có thể xanh.
  Căn cứ: Rủi ro lộ tên nguồn có thật nhưng mẫu giữ riêng chưa chạy model, và còn lệnh quét payload riêng nên còn lớp chặn khác.
  file: `_acceptance/khoa-gom-hai-tang/probes/gt5-quet-ten.test.mjs`
  severity: medium
  Đề xuất: known-limits

- **Hình dạng 4 — ca che source_ids chỉ assert vắng chuỗi, không có đối chứng dương cho đầu ra đã che**
  Người dùng thấy gì: Kiểm tra che mã định danh nguồn chưa chặt: một bộ che xoá cả câu cũng vẫn qua. Không làm lộ thông tin, chỉ làm bài kiểm kém nhạy.
  Căn cứ: Chỉ làm kiểm tra kém chặt, không lộ hay mất dữ liệu của người dùng, và chi phí chặt thêm không đáng so với hậu quả.
  file: `_acceptance/khoa-gom-hai-tang/probes/gt5-quet-ten.test.mjs`
  severity: low
  Đề xuất: wont-fix

- **Gom hai tầng bật: trường của tin lấy từ bài đầu theo thứ tự parsed, có thể là bài thiếu trường đã được nhập vào tin đầy đủ (r2 · tệp đã đổi)**
  Người dùng thấy gì: Khi một tin được gộp từ nhiều bài, có thể tin hiện thiếu diện tích hoặc số phòng dù có bài trong tin ghi đủ. Người xem thấy thông tin kém đầy đủ hơn thực tế, nhưng bài gốc vẫn còn trong tin.
  Căn cứ: Chỉ làm thiếu một số ô thông tin trên một phần tin gộp, không mất bài gốc và không sai nhóm; sửa được ở lượt riêng sau khi thấy số liệu thật.
  file: `pipeline/transform-zalo.mjs`
  severity: medium
  Đề xuất: known-limits

- **Tầng một gộp bài cùng người, cùng chữ nhưng khác loại tin hoặc khác phường (do suy theo nhóm) vào một tin, chỉ giữ giá trị của bài đầu (r2)**
  Người dùng thấy gì: Cùng một người đăng cùng một nội dung vào hai nhóm khác mục đích hoặc khác khu vực có thể bị gộp thành một tin, mang loại tin của bài đầu. Người xem có thể thấy tin mang nhãn bán trong khi có bài là cho thuê.
  Căn cứ: Chỉ xảy ra với bài đăng chéo nhóm và không xoá dữ liệu; mức gộp nhầm chung đã được đo ở thước chất lượng, sửa riêng sau nếu số đo cho thấy đáng kể.
  file: `pipeline/lib/gom-tin-hai-tang.mjs`
  severity: medium
  Đề xuất: known-limits

- **Hình dạng 2 — Fixture viết tay đúng khuôn bên đọc: bai() dựng sẵn trường đã đọc cho gomHaiTang, không đi qua parsePost (r2)**
  Người dùng thấy gì: Bộ kiểm tự động của việc gom tin dùng dữ liệu mẫu viết tay nên có thể không phát hiện nếu cách đọc giá hay diện tích từ chữ bài sai lệch. Người dùng cuối không thấy ngay, rủi ro là lỗi đọc lọt qua kiểm tra.
  Căn cứ: Không ảnh hưởng dữ liệu hay người dùng trực tiếp; các phép đo trên dữ liệu thật vẫn chạy nên lỗi lớn vẫn bị bắt, bổ sung test sau không đắt.
  file: `pipeline/scripts/gom-tin-hai-tang.test.mjs`
  severity: medium
  Đề xuất: known-limits

- **Hình dạng 1 + 2 — Đo chữ của câu SQL thay vì đầu ra, và từ điển phân khu viết tay theo khuôn SQL.tuDien (r2)**
  Người dùng thấy gì: Một bài kiểm tự động về từ điển phân khu chỉ so chữ của câu truy vấn thay vì kết quả thật. Người dùng không bị ảnh hưởng trực tiếp.
  Căn cứ: Đã có phép đo trên dữ liệu thật phủ đúng chỗ này, nên sửa bài kiểm phụ tốn công hơn lợi ích nhận được.
  file: `pipeline/scripts/gom-tin-phan-khu.test.mjs`
  severity: low
  Đề xuất: wont-fix

⚠ Cụm ngoài vùng phủ: 5/7 lỗi rơi vào file không bộ đo nào phủ (_acceptance/khoa-gom-hai-tang/evals.yaml, _acceptance/khoa-gom-hai-tang/probes/gt5-db.mjs, _acceptance/khoa-gom-hai-tang/probes/gt5-chay-thu.mjs, _acceptance/khoa-gom-hai-tang/probes/gt5-quet-ten.test.mjs) — dừng và quyết: mở rộng hợp đồng hay rút phạm vi.
