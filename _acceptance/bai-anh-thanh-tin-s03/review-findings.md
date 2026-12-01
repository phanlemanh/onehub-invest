## Trong hợp đồng

- **sync-cloud silently treats a missing s03_image_offer_ids view as "no image-read offers", so the filter fails open**
  file: `pipeline/sync-cloud.mjs:306`
  severity: medium
  AC: AC-8
  source: bugs
  detail: `locTinAnh` only checks `to_regclass('s03_image_offer_ids')`. When the view is missing it returns { coAnh: false }, and the sale_offers, property_offers, offer_price_rank, properties and sellers reads drop the filter, with no warn and no error. The view depends on the sale_offers view, while image-read offers come from the switch and the s03_image_post_reads log, not from the view. Two cases where the view is gone but image offers are still live in sale_offers: a `DROP VIEW sale_offers CASCADE` (needed to drop a column from the view), or rolling back in the wrong order from the migration 119 comment (DROP VIEW before switching off and re-running the transform). In either case the next cloud sync sends every image-read offer, plus its seller, property and rank, to the cloud without any signal. The fallback exists so code merged before 119 is applied still runs. It should only skip the filter when s03_image_post_reads is also absent; when the log table exists but the view does not, it should throw or at least warn.

## Ngoài hợp đồng — người quyết ở Gate 2

Các lỗi dưới đây nằm ngoài phạm vi đã duyệt ở Cổng Phạm vi và CHƯA qua bác bỏ đối kháng — người quyết, máy không sửa và không chấm thứ máy không được sửa.

- **Số phòng ngủ do model đọc từ ảnh được ghi vào field_assertions dưới method parser, tier observed, thay vì e2_llm**
  Người dùng thấy gì: Số phòng ngủ do máy đọc từ ảnh bị ghi sổ như thể do bộ đọc chữ lấy ra, nên người soát sổ nhìn riêng dòng đó sẽ hiểu sai nguồn. Giá trị vẫn đúng và vẫn truy ngược được qua sổ dấu vết.
  Căn cứ: Chỉ lệch nhãn nguồn trong sổ nội bộ, không làm sai số liệu hay lộ dữ liệu, và vẫn truy ngược được nên nhẹ; sửa sau cũng không đắt.
  file: `pipeline/transform-zalo.mjs`
  severity: medium
  Đề xuất: known-limits

- **Lib bài ảnh viết tay giá trị enum («medium», «offer») thay vì lấy từ vocab.generated**
  Người dùng thấy gì: Một vài giá trị cố định được viết tay thay vì lấy từ sổ từ vựng chung. Hôm nay người dùng không thấy gì khác, chỉ rủi ro nếu sau này sổ đổi mã.
  Căn cứ: Không ảnh hưởng người dùng hiện tại, chỉ là rủi ro bảo trì xa, nên ghi vết và không mở việc riêng.
  file: `pipeline/lib/bai-anh-thanh-tin.mjs`
  severity: low
  Đề xuất: wont-fix

- **do-ten-nguon-cloud.mjs nói đo ĐÚNG payload sync, nhưng gọi localReadSql không có bộ lọc tin ảnh nên giờ đo tập lớn hơn**
  Người dùng thấy gì: Báo cáo so sánh số liệu giữa máy thu và cloud có thể lệch một ít sau khi bật tính năng, vì phía máy thu đếm cả tin đọc từ ảnh vốn không lên cloud. Không có dữ liệu nào bị lộ.
  Căn cứ: Chỉ làm số đối chiếu lệch và gây nhầm khi soát, không mất hay lộ dữ liệu, và người vận hành có thể hiểu được nếu được ghi chú.
  file: `scripts/do-ten-nguon-cloud.mjs`
  severity: low
  Đề xuất: known-limits

- **Image offer that merges posts from several people gets seller_ref from the anchor poster but seller_name from whoever posted last**
  Người dùng thấy gì: Khi một tin ảnh gộp bài của nhiều người, tin được tính cho người đăng đầu tiên nhưng có thể hiện tên người đăng sau. Tin này ở lại máy thu, không lên cổng Invest.
  Căn cứ: Chỉ sai tên hiển thị trong phạm vi nội bộ máy thu, không lên cổng công khai và chỉ xảy ra với tin gộp nhiều người.
  file: `pipeline/lib/bai-anh-thanh-tin.mjs`
  severity: medium
  Đề xuất: known-limits

- **E10 probe computes lost text offers (`mat`) but never gates on it, so a text offer disappearing still passes**
  Người dùng thấy gì: Bước đo trên bản chép có thể báo đạt dù một tin chữ biến mất, nếu cùng lúc có tin chữ khác xuất hiện thay. Người ký cần biết phép đo này yếu hơn lời hứa.
  Căn cứ: Chỉ làm bằng chứng nghiệm thu yếu hơn, không đụng dữ liệu thật; hợp đồng đã khai rõ nên người ký biết khi ký.
  file: `_acceptance/bai-anh-thanh-tin-s03/probes/do-may-thu.mjs`
  severity: low
  Đề xuất: known-limits

- **Hình dạng 4 (âm tính một mình, không ghim thông điệp): dot-bien.mjs coi đột biến E5 là «đỏ» chỉ vì có ca hỏng, mà ca hỏng lại do chính đột biến làm hỏng ca đột biến tự có của itest**
  Người dùng thấy gì: Bằng chứng cho thấy bộ kiểm bắt được lỗi so trùng tin có thể không chắc chắn như báo cáo, vì ca đỏ có thể do một nguyên nhân khác. Hành vi thật của tính năng không bị chứng minh là sai.
  Căn cứ: Chỉ làm bằng chứng kiểm thử yếu đi, không làm sai dữ liệu người dùng; sửa sau không tốn nhiều.
  file: `_acceptance/bai-anh-thanh-tin-s03/probes/dot-bien.mjs`
  severity: medium
  Đề xuất: known-limits

- **Hình dạng 4 (không ghim thông điệp): đột biến E2 «sinh mã mới mỗi lượt» bị giết bởi assert «có tin», không phải bởi assert giữ mã khi chạy lại**
  Người dùng thấy gì: Bộ kiểm có bắt lỗi mã tin đổi mỗi lượt nhưng không bằng đúng phép kiểm dự định. Tính năng không bị chứng minh sai.
  Căn cứ: Chỉ là chất lượng kiểm thử, lỗi vẫn bị bắt nên rủi ro cho người dùng rất thấp.
  file: `pipeline/tests/bai-anh-thanh-tin.itest.mjs`
  severity: medium
  Đề xuất: known-limits

- **Hình dạng 4 (không ghim thông điệp): ca AC-7 from_date assert không có thông điệp, trong khi E7 hứa thông điệp nêu số tin**
  Người dùng thấy gì: Khi bộ kiểm báo lỗi về ngày bắt đầu, thông báo không nói rõ tin nào lệch, nên người sửa phải tự tìm. Không ảnh hưởng người dùng.
  Căn cứ: Chỉ làm chẩn đoán lỗi khó đọc hơn, không ảnh hưởng dữ liệu hay người dùng; không đáng mở việc.
  file: `pipeline/tests/bai-anh-thanh-tin.itest.mjs`
  severity: low
  Đề xuất: wont-fix

- **Hình dạng 6 (đo cây khác cây đang kiểm): dot-bien-ket-qua.txt chạy ở sha 519d735, khi dot-bien.mjs và ma trận itest hiện tại chưa có**
  Người dùng thấy gì: Tệp kết quả thử đột biến được chạy trên bản mã cũ nên không phản ánh bản đang nghiệm thu. Người ký cần biết đây là số liệu cũ.
  Căn cứ: Chỉ là bằng chứng cũ, đã ghi rõ trong hợp đồng và được đo lại trong lượt chấm nên không gây hại cho người dùng.
  file: `_acceptance/bai-anh-thanh-tin-s03/probes/dot-bien-ket-qua.txt`
  severity: low
  Đề xuất: known-limits

- **Hình dạng 3 (đếm thay cho quan hệ): do-may-thu.mjs tính `mat` (tin chữ mất) nhưng ngưỡng chỉ so số lượng tin chữ sống**
  Người dùng thấy gì: Phép đo trên bản chép chỉ so tổng số tin chữ chứ không so từng tin, nên một tin mất rồi một tin mới thay vào vẫn qua. Người ký cần biết giới hạn này.
  Căn cứ: Chỉ làm phép đo yếu hơn lời hứa, đã được khai sẵn và không đụng dữ liệu thật.
  file: `_acceptance/bai-anh-thanh-tin-s03/probes/do-may-thu.mjs`
  severity: low
  Đề xuất: known-limits

- **Hình dạng 3 (quan hệ với tổng thể chỉ được soát bằng khuôn): do-dung.mjs không chứng minh được 100 dòng là 100 tin đầu theo thứ tự băm của toàn bộ tin đọc từ ảnh**
  Người dùng thấy gì: Bước soát mẫu 100 tin chỉ kiểm khuôn của bảng mẫu, không chứng minh mẫu đúng là 100 tin đầu theo thứ tự đã khai. Người ký cần tự soát bảng đối chiếu ở Cổng Bằng chứng.
  Căn cứ: Chỉ làm bằng chứng lấy mẫu kém chặt hơn, đã khai trước và người ký vẫn soát tay bảng đối chiếu nên rủi ro thấp.
  file: `_acceptance/bai-anh-thanh-tin-s03/probes/do-dung.mjs`
  severity: low
  Đề xuất: known-limits

⚠ Cụm ngoài vùng phủ: 3/12 lỗi rơi vào file không bộ đo nào phủ (scripts/do-ten-nguon-cloud.mjs, _acceptance/bai-anh-thanh-tin-s03/probes/dot-bien.mjs, _acceptance/bai-anh-thanh-tin-s03/probes/dot-bien-ket-qua.txt) — dừng và quyết: mở rộng hợp đồng hay rút phạm vi.
