# Review findings: khach-api-bon-bang-va-quyen (round 1)

## Trong hợp đồng

- **mau.mjs nuốt lỗi khi dựng lược đồ mẫu: seed.sql hỏng mà E5 vẫn xanh**
  file: `_acceptance/khach-api-bon-bang-va-quyen/probes/mau.mjs:104`
  severity: medium
  AC: AC-5
  source: bugs
  detail: Ở bước (b), lỗi khi áp `data-api/db/schema.sql` hay `seed.sql` chỉ được in bằng console.log rồi ROLLBACK. Lỗi không được đẩy vào `loi`, nên probe vẫn thoát 0 và in dòng thành công «lược đồ mẫu đủ 4 bảng khớp migration … 4 bảng rỗng». Với schema.sql, lỗi vẫn bị bắt gián tiếp: tệp không có BEGIN nên câu lệnh nhiều câu chạy trong một giao dịch ngầm; lỗi là lùi hết, bốn bảng mất và probe báo «thiếu bảng». Với seed.sql thì không: bốn bảng PB13 đã có từ schema.sql, nên khi seed.sql lỗi (TRUNCATE hay INSERT sai sau khi lược đồ đổi) mọi so sánh vẫn khớp và E5 xanh. E5 lại tuyên bố đã dựng DB mẫu từ «schema.sql + seed.sql». Ca đỏ của pha.mjs cũng không phủ đường này. Cách sửa: thêm `loi.push(\`PB13 dựng lược đồ mẫu lỗi: ${ten} …\`)` trong khối catch; vẫn giữ ROLLBACK để đọc được ảnh lược đồ sau đó.
  rationale: AC-5(b) đòi dựng DB mẫu từ schema.sql cộng seed.sql và đo bốn bảng rỗng; probe báo xanh khi seed lỗi nên phép đo AC-5(b) rỗng.

- **Hình dạng 3 (chỉ soát chuỗi có mặt trong khi lời hứa là quan hệ): AC-7a hứa tệp test chỉ đổi mốc 41 → 45, probe chỉ soát đường dẫn**
  file: `_acceptance/khach-api-bon-bang-va-quyen/probes/pham-vi.mjs:95`
  severity: medium
  AC: AC-7
  source: measurement
  detail: Contract AC-7(a) giới hạn nội dung thay đổi: `scripts/data-api-ten-nguon.test.mjs` chỉ được đổi «mốc đối tượng của PB21: bốn dòng `BASE TABLE api_*`, số phần tử 41 → 45». pham-vi.mjs không đo giới hạn đó. Tệp chỉ đi qua `CHO` bằng regex đường dẫn `/^scripts\/data-api-ten-nguon\.test\.mjs$/` (dòng 95), và `soatTep` (dòng 106-109) chỉ xét tên tệp có khớp hay không. Với `_acceptance/config.yaml` probe có đọc diff từng dòng (`soatConfig`, dòng 110-120), còn với tệp test này thì không có bước tương tự. Kết quả: nhánh sửa bất kỳ assert nào khác trong bộ soát tên nguồn PB5/PB21 (nới danh sách, xoá ca) vẫn ra «đều trong ranh giới». Chiều đỏ `pha-tep` (dòng 147) cũng chỉ cấy tên tệp, không cấy một dòng đổi ngoài mốc.
  rationale: AC-7(a) giới hạn nội dung đổi của tệp test PB21 chỉ ở mốc 41 → 45, nhưng probe chỉ kiểm đường dẫn tệp nên lời hứa này chưa được đo.

## Ngoài hợp đồng — người quyết ở Gate 2

Các lỗi dưới đây nằm ngoài phạm vi đã duyệt ở Cổng Phạm vi và CHƯA qua bác bỏ đối kháng — người quyết, máy không sửa và không chấm thứ máy không được sửa.

- **mau.mjs và pham-vi.mjs --lui chạy migration 141 rồi lui-141 trên DATABASE_URL bất kỳ mà không kiểm đó là DB thử oneinvest_suite_***
  Người dùng thấy gì: Nếu ai đó chạy thẳng bài kiểm tra trên cơ sở dữ liệu thật của máy thu thay vì bản thử, nó có thể xoá bốn bảng khách API và role đi kèm. Đường chạy chuẩn thì không dính chuyện này.
  Căn cứ: Chỉ xảy ra khi chạy sai cách bằng tay, chưa có khách API thật trong bảng, và sửa sau vẫn rẻ nên ghi lại là đủ.
  file: `_acceptance/khach-api-bon-bang-va-quyen/probes/mau.mjs`
  severity: medium
  Đề xuất: known-limits

- **mau.mjs chạy lui-141 với .catch(() => {}): role onehub_data_api có thể sót trên cụm :5433 mà không ai biết**
  Người dùng thấy gì: Sau một lượt kiểm tra, một tài khoản kỹ thuật của API có thể còn sót trên máy mà không ai được báo. Nó không chứa dữ liệu và không ảnh hưởng người dùng.
  Căn cứ: Hậu quả nhẹ, không mất hay lộ dữ liệu, có đường dọn tay và đã có ca kiểm riêng cho việc dọn này ở bộ test chính.
  file: `_acceptance/khach-api-bon-bang-va-quyen/probes/mau.mjs`
  severity: low
  Đề xuất: known-limits

- **Hình dạng 6 (đo thứ khác cây đang kiểm): luoc-do, mau và pha áp 141 lên bản chép của DB chung, mà 141 dùng CREATE TABLE IF NOT EXISTS**
  Người dùng thấy gì: Sau khi bốn bảng khách API được áp lên máy thu, các bài kiểm tra có thể kiểm bảng đã có sẵn thay vì kiểm tệp migration mới, nên một thay đổi sai vẫn có thể qua mặt.
  Căn cứ: Chỉ có hiệu lực từ bước triển khai sau này, không ảnh hưởng người dùng hiện tại và có thể sửa ở lượt đó khi đã rõ tình trạng máy thu.
  file: `_acceptance/khach-api-bon-bang-va-quyen/probes/luoc-do.test.mjs`
  severity: medium
  Đề xuất: known-limits

Cụm ngoài vùng phủ: cluster: n-a (không đo được — không eval nào khai paths, hoặc dưới ngưỡng cụm).
