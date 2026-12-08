# Review findings: bai-anh-thanh-tin-s03 (vòng 5)

## Trong hợp đồng

- **Hình dạng 3: «chuỗi có mặt» thay cho quan hệ. Bài có nhãn riêng chỉ được kiểm là accepted, không kiểm nó dùng đúng nhãn riêng**
  AC: AC-4
  file: `pipeline/lib/bai-anh-thanh-tin.test.mjs:163`
  severity: medium
  source: measurement
  detail: Ca «xetBaiAnh: tệp mang hai nhãn khác nhau → nhan-xung-dot; bài có nhãn riêng vẫn dùng nhãn riêng» hứa một quan hệ: bài a1 đi với nhãn 1, bài a2 đi với nhãn 2 (giá 5 tỷ). Nhưng các assert chỉ là `theo.a1.outcome === "accepted"`, `theo.a2.outcome === "accepted"` và `r.parsed.length === 2`. Nếu lõi gán cùng một nhãn cho cả hai bài (vd cả hai lấy label_id 1, giá 3,2 tỷ), cả ba assert vẫn xanh. Không có assert nào so `theo.a1.label_id` với 1, `theo.a2.label_id` với 2, hay giá của tin a2. Thêm nữa, db.sh GT9-AC-4 chỉ chạy các ca itest có tên «GT9-AC-4 …», nên vế «bài có nhãn riêng dùng nhãn riêng» trong expected của E4 không có phép đo nào trong lệnh của eval.
  rationale: AC-4 nói rõ «bài có nhãn riêng thì dùng nhãn riêng», và phép đo hiện không bắt được lỗi gán nhầm nhãn.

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
