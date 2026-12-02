## Trong hợp đồng

- **Hình dạng 3 (assert có mặt thay cho quan hệ giá trị): ca AC-3 chỉ kiểm tin xung đột và tin chưa gắn «khác NULL», không so với giá trị đã cấy**
  file: `pipeline/tests/nguyen-van-theo-tin.itest.mjs:708`
  severity: medium
  AC: AC-3
  source: measurement
  detail: Ca cấy cùng một toà «S7.77» vào mọi bài qua `cayDat` (dòng 676–681). Sau đó dòng 708–709 chỉ kiểm `assert.notEqual(theo[xd.offer_id], null)` và `assert.notEqual(theo[chua.offer_id], null)`. Lời hứa E3 «tin xung đột … được điền như tin chưa gắn» là một quan hệ: giá trị điền phải bằng giá trị đạt chuẩn đã cấy, tức `S7.77`. Một bản điền sai giá trị vẫn qua hai assert này, ví dụ lấy bản đọc thật cũ của bài hay giá trị của bài khác. Cũng trong ca này, câu SELECT ở dòng 703 chỉ lấy `building_name_post`. Vì vậy vế «tin gắn mức toà, mức vùng → hai cột NULL» không có assert nào cho `subdivision_name_post`.
  rationale: AC-3 đòi tin đã gắn nút có hai cột NULL và tin xung đột được điền đúng như tin chưa gắn, nhưng phép kiểm chỉ xem khác NULL và bỏ cột phân khu.

- **Hình dạng 4 (assert âm tính đứng một mình): E9 đòi «tin gắn nút còn nhãn = 0» nhưng bộ đếm không có đối chứng dương và chỉ nhìn dòng toà**
  file: `_acceptance/hien-toa-phan-khu-nguyen-van/probes/do-may-thu.mts:79`
  severity: medium
  AC: AC-9
  source: measurement
  detail: Dòng 79 chỉ tăng `k.ganConNhan` khi có dòng nhãn `OFFER_BLOCK_LABEL` và `d.registry!.block`. Mã thoát (dòng 107) đòi `ganConNhan === 0`, nhưng probe không cấy tin gắn nào còn mang nhãn «theo tin đăng» để chứng minh bộ đếm có thể khác 0. Đối chứng đỏ duy nhất của probe (`hong > daDien`) đo luật điền, không đo bộ đếm này. Thêm nữa, phép lọc bỏ hẳn trường hợp `OFFER_SUBZONE_LABEL` của tin gắn mức vùng có tên phân khu Danh bạ. Nếu `toaPhanKhuRows` hồi quy và hiện «Phân khu · theo tin đăng» cho tin đã gắn, số 0 vẫn đạt. Như vậy số 0 không phân biệt được «không vi phạm» với «bộ đếm không bao giờ đếm».
  rationale: AC-9 đòi tin đã gắn nút còn nhãn «theo tin đăng» bằng 0 trên dữ liệu thật, mà bộ đếm không chứng minh được nó có thể đếm khác 0.

## Ngoài hợp đồng — người quyết ở Gate 2

Các lỗi dưới đây nằm ngoài phạm vi đã duyệt ở Cổng Phạm vi và CHƯA qua bác bỏ đối kháng — người quyết, máy không sửa và không chấm thứ máy không được sửa.

- **Building/subdivision names masked by sync are not counted in the masking warning**
  Người dùng thấy gì: Khi tên toà hay phân khu bị che vì chứa tên nguồn thật, nhật ký đồng bộ không báo số lượng bị che. Người vận hành có thể thấy số tên trên cloud ít hơn máy thu mà không biết lý do.
  Căn cứ: Dữ liệu vẫn được che đúng nên không lộ gì, chỉ thiếu dấu vết để giải thích chênh lệch, và bổ sung lúc nào cũng rẻ.
  file: `pipeline/sync-cloud.mjs`
  severity: low
  Đề xuất: known-limits

Cụm ngoài vùng phủ: cluster: n-a (không đo được — không eval nào khai paths, hoặc dưới ngưỡng cụm).
