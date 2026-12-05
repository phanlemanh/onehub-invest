# Review findings: khoa-gom-hai-tang (vòng 2)

# Review findings: khoa-gom-hai-tang (round 2)

## Trong hợp đồng

- **mau-giu-rieng.mjs che tên nguồn bằng danh sách tự SELECT, bỏ qua bộ nạp chung: định danh source_ids (tầng A) không bị che trong payload gửi Opus/Sonnet**
  AC: AC-9
  file: `_acceptance/khoa-gom-hai-tang/probes/mau-giu-rieng.mjs:35`
  severity: medium
  source: conventions
  detail: Payload của mẫu giữ riêng được gửi cho Opus và Sonnet theo lối A, là hai model nằm ngoài danh sách ba model được nhận chữ bài nguyên văn (AGENTS luật 6). Vì vậy payload bắt buộc phải che tên nguồn. Lệnh dựng danh sách che bằng `SELECT code, real_name FROM source_registry` rồi map thành `{code, realName}`, và chỉ dùng danh sách đó cho cả maskSourceNames lẫn bước quét lại findSourceNames. Cách này khác pattern sẵn có `pipeline/lib/source-name-entries.mjs` (`docSourceNameEntries`/`entriesFromRows`): hàm chung đưa thêm mọi định danh trong `source_ids` (định danh tài khoản, tầng A) và cờ `match_whole` (migration 112). Hậu quả là chữ bài có định danh trong source_ids vẫn đi nguyên vào payload, và bước tự quét `lo` cũng không bắt được nên báo «quét tên nguồn: 0». Chính vòng này đã sửa đúng lỗi đó ở gt5-quet-ten.mjs (commit b51f6ebb3 chuyển sang bộ nạp chung), nhưng bộ dựng payload, tức chỗ dữ liệu thật rời máy, vẫn giữ cách cũ. Bước quét ở gt5-thuoc.mjs chỉ chạy lúc chấm, sau khi payload đã gửi đi. Nên thay bằng `docSourceNameEntries(c)`, rỗng thì dừng, để bộ che và bộ quét dùng cùng một luật.
  rationale: AC-9 đòi mọi bài gửi model ngoài ba model được nhận nguyên văn phải qua bộ che tên nguồn và lệnh quét in 0 tên nguồn thật; danh sách che thiếu định danh làm điều này không đảm bảo.

## Ngoài hợp đồng — người quyết ở Gate 2

Các lỗi dưới đây nằm ngoài phạm vi đã duyệt ở Cổng Phạm vi và CHƯA qua bác bỏ đối kháng — người quyết, máy không sửa và không chấm thứ máy không được sửa.

- **Gom hai tầng bật: trường của tin lấy từ bài đầu theo thứ tự parsed, có thể là bài thiếu trường đã được nhập vào tin đầy đủ**
  Người dùng thấy gì: Khi một tin được gộp từ nhiều bài, có thể tin hiện thiếu diện tích hoặc số phòng dù có bài trong tin ghi đủ. Người xem thấy thông tin kém đầy đủ hơn thực tế, nhưng bài gốc vẫn còn trong tin.
  Căn cứ: Chỉ làm thiếu một số ô thông tin trên một phần tin gộp, không mất bài gốc và không sai nhóm; sửa được ở lượt riêng sau khi thấy số liệu thật.
  file: `pipeline/transform-zalo.mjs`
  severity: medium
  Đề xuất: known-limits

- **Tầng một gộp bài cùng người, cùng chữ nhưng khác loại tin hoặc khác phường (do suy theo nhóm) vào một tin, chỉ giữ giá trị của bài đầu**
  Người dùng thấy gì: Cùng một người đăng cùng một nội dung vào hai nhóm khác mục đích hoặc khác khu vực có thể bị gộp thành một tin, mang loại tin của bài đầu. Người xem có thể thấy tin mang nhãn bán trong khi có bài là cho thuê.
  Căn cứ: Chỉ xảy ra với bài đăng chéo nhóm và không xoá dữ liệu; mức gộp nhầm chung đã được đo ở thước chất lượng, sửa riêng sau nếu số đo cho thấy đáng kể.
  file: `pipeline/lib/gom-tin-hai-tang.mjs`
  severity: medium
  Đề xuất: known-limits

- **Hình dạng 2 — Fixture viết tay đúng khuôn bên đọc: bai() dựng sẵn trường đã đọc cho gomHaiTang, không đi qua parsePost**
  Người dùng thấy gì: Bộ kiểm tự động của việc gom tin dùng dữ liệu mẫu viết tay nên có thể không phát hiện nếu cách đọc giá hay diện tích từ chữ bài sai lệch. Người dùng cuối không thấy ngay, rủi ro là lỗi đọc lọt qua kiểm tra.
  Căn cứ: Không ảnh hưởng dữ liệu hay người dùng trực tiếp; các phép đo trên dữ liệu thật vẫn chạy nên lỗi lớn vẫn bị bắt, bổ sung test sau không đắt.
  file: `pipeline/scripts/gom-tin-hai-tang.test.mjs`
  severity: medium
  Đề xuất: known-limits

- **Hình dạng 1 + 2 — Đo chữ của câu SQL thay vì đầu ra, và từ điển phân khu viết tay theo khuôn SQL.tuDien**
  Người dùng thấy gì: Một bài kiểm tự động về từ điển phân khu chỉ so chữ của câu truy vấn thay vì kết quả thật. Người dùng không bị ảnh hưởng trực tiếp.
  Căn cứ: Đã có phép đo trên dữ liệu thật phủ đúng chỗ này, nên sửa bài kiểm phụ tốn công hơn lợi ích nhận được.
  file: `pipeline/scripts/gom-tin-phan-khu.test.mjs`
  severity: low
  Đề xuất: wont-fix

Cụm ngoài vùng phủ: cluster: n-a (không đo được — không eval nào khai paths, hoặc dưới ngưỡng cụm).
