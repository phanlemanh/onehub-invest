# Review findings: bai-anh-thanh-tin-s03 (vòng 6)

## Trong hợp đồng

Không có mục mới ở vòng 6.

- Mục AC-4 của vòng 5 («bài có nhãn riêng chỉ được kiểm là accepted») đã sửa ở 81a2005a0: test thuần `pipeline/lib/bai-anh-thanh-tin.test.mjs:166` nay so `label_id`, `label_post_id` của từng bài và giá tin 3,2 tỷ / 5 tỷ; itest mới «GT9-AC-4 bài có nhãn riêng dùng nhãn riêng …» nằm trong tập db.sh GT9-AC-4 chạy (E4 vòng 6: 2 ca đạt). Theo đọc mã, gán nhầm một nhãn cho cả hai bài sẽ làm đỏ các assert này; người chấm chưa chạy đột biến để chứng điều đó.
- Mốc dữ liệu E10 (094f68be7): `DELETE FROM stg_zalo_posts WHERE captured_at > GT9_CAT` chạy sau rào tên DB `oneinvest_suite_*` (`probes/do-may-thu.mjs:19`), nên chỉ chạm bản chép. Ngưỡng 60–95 và dung sai giữ nguyên; điều kiện mới khớp lời Mạnh ở dòng sổ d-20261208T090553Z-51.

## Ngoài hợp đồng — người quyết ở Gate 2

Các lỗi dưới đây nằm ngoài phạm vi đã duyệt ở Cổng Phạm vi và CHƯA qua bác bỏ đối kháng — người quyết, máy không sửa và không chấm thứ máy không được sửa.

- **Số phòng ngủ do model đọc từ ảnh được ghi thành phát biểu kiểu parser/observed, mất dấu nguồn LLM**
  Người dùng thấy gì: Số phòng ngủ do máy đọc từ ảnh bị ghi lại như thể đọc từ chữ bài. Khi soát hay rút dữ liệu sau này, người vận hành không phân biệt được số nào do máy đoán từ ảnh.
  Căn cứ: Số liệu vẫn đúng và vẫn có sổ dấu vết riêng cho bài ảnh, nhưng nhãn nguồn sai làm khó việc soát về sau; sửa cần thiết kế riêng nên nên tách việc.
  file: `pipeline/transform-zalo.mjs`
  severity: medium
  Đề xuất: new-contract

- **ROADMAP §2 as-built và §5 chỉ mục ADR chưa cập nhật cho migration 119, lọc sync-cloud và ADR-0018**
  Người dùng thấy gì: Tài liệu lộ trình chưa ghi đủ các bảng và bộ lọc mới của tính năng này. Người dùng cuối không bị ảnh hưởng, chỉ người đọc tài liệu có thể thiếu thông tin.
  Căn cứ: Chỉ là thiếu ghi chép, không ảnh hưởng dữ liệu hay người dùng, và bổ sung lúc nào cũng rẻ.
  file: `docs/ROADMAP.md`
  severity: low
  Đề xuất: known-limits

- **Probe đột biến chạy trên HEAD, không trên cây đang sửa, dù chú thích nói có lấy phần đang sửa**
  Người dùng thấy gì: Bộ kiểm thử đột biến có thể đo nhầm mã đã commit thay vì mã đang sửa, nên có thể báo xanh khi cây còn bẩn. Không ảnh hưởng dữ liệu hay người dùng cuối.
  Căn cứ: Chỉ ảnh hưởng độ tin của bằng chứng khi chạy trên cây chưa commit, người chấm tự tránh được bằng cách commit trước.
  file: `_acceptance/bai-anh-thanh-tin-s03/probes/dot-bien.mjs`
  severity: low
  Đề xuất: known-limits

- **Hình dạng 3 và 5: bộ lọc tin ảnh của offer_registry_link chỉ được kiểm bằng chuỗi có mặt; phép quét lớp và đột biến bỏ sót bảng này**
  Người dùng thấy gì: Phép kiểm cho một bảng liên kết tin chưa đủ chặt, nên nếu bộ lọc hỏng thì có thể không bị phát hiện. Hiện chưa có bằng chứng dữ liệu tin ảnh bị lộ lên cloud.
  Căn cứ: Bốn bảng chính đã được kiểm chặt và bảng này chỉ là liên kết phụ; nếu có sai thì không lộ nội dung tin ra ngoài, và bổ sung phép kiểm sau không tốn kém.
  file: `pipeline/tests/bai-anh-thanh-tin.itest.mjs`
  severity: medium
  Đề xuất: known-limits

- **Hình dạng 3: mẫu «do hạt cố định chọn» chỉ được kiểm tính nhất quán bên trong, không kiểm quan hệ với tổng thể**
  Người dùng thấy gì: Bảng 100 tin để Mạnh soát độ đúng có thể không đúng là 100 tin chọn theo hạt cố định nếu ai đó sửa bảng. Phép đo độ đúng vì thế dựa vào sự tin cậy hơn là kiểm tra máy.
  Căn cứ: Đã được thừa nhận và ship với giới hạn này ở cổng phạm vi; người ký soát trực tiếp bảng nên rủi ro thấp.
  file: `_acceptance/bai-anh-thanh-tin-s03/probes/do-dung.mjs`
  severity: medium
  Đề xuất: known-limits

- **Hình dạng 4: so bằng có thể đúng một cách rỗng vì không có đối chứng dương cho tin chữ**
  Người dùng thấy gì: Phép kiểm «tắt công tắc thì tin chữ không đổi» có thể xanh một cách rỗng nếu bài chữ không thành tin. Khi đó lời hứa tin chữ giữ nguyên chưa thật sự được đo ở ca này.
  Căn cứ: Đã được ghi nhận là giới hạn đã biết; các phép đo khác vẫn phủ phần lớn việc này và bổ sung sau rẻ.
  file: `pipeline/tests/bai-anh-thanh-tin.itest.mjs`
  severity: low
  Đề xuất: known-limits

Cụm ngoài vùng phủ: cluster: n-a (không đo được — không eval nào khai paths, hoặc dưới ngưỡng cụm).
