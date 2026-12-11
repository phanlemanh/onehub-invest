# Review findings: sync-khong-ket-vi-dai (round 2)

## Trong hợp đồng

Không có finding nào map được vào AC.

## Ngoài hợp đồng — người quyết ở Gate 2

Các lỗi dưới đây nằm ngoài phạm vi đã duyệt ở Cổng Phạm vi và CHƯA qua bác bỏ đối kháng — người quyết, máy không sửa và không chấm thứ máy không được sửa.

- **cauDemMan chép tay hằng giá, ngày, nguồn ẩn, trái lời E8 «đọc từ cùng nguồn với cổng, không chép tay»**
  Người dùng thấy gì: Lệnh đếm tin thuê trên danh sách công khai tự giữ các con số riêng thay vì đọc từ cùng chỗ với cổng. Số đếm vẫn đúng, nếu cổng đổi thì một bài kiểm tra sẽ báo lệch.
  Căn cứ: Hậu quả nhẹ: chỉ là cách viết, người dùng không thấy gì, và bài kiểm tra tự bắt khi hai bên lệch nhau.
  file: `pipeline/lib/dien-tich-suy-ra.mjs`
  severity: low
  Đề xuất: known-limits

- **paths của E8 thiếu pipeline/lib/dien-tich-suy-ra.mjs, là tệp chứa cauDemMan và demMan**
  Người dùng thấy gì: Hồ sơ nghiệm thu liệt kê thiếu một tệp liên quan tới phép đếm tin thuê. Người dùng cuối không bị ảnh hưởng gì.
  Căn cứ: Không ảnh hưởng người dùng, chỉ làm hồ sơ liên kết kém đầy đủ, sửa sau rẻ nhưng không đáng mở việc.
  file: `_acceptance/sync-khong-ket-vi-dai/evals.yaml`
  severity: low
  Đề xuất: wont-fix

- **Chiều đỏ `--dem-man --bo-dai` của E8 không bao giờ đỏ được: `co_dai` luôn bằng 0 theo cách dựng câu**
  Người dùng thấy gì: Phép thử chứng minh số tin có dải phụ thuộc vào vế dải luôn báo đạt, dù dữ liệu thế nào. Số tin hiện cho người dùng vẫn đúng, chỉ là phép thử này kém sức chứng minh.
  Căn cứ: Không làm sai số liệu người dùng thấy; chỉ làm một phép tự kiểm yếu đi, và phép kiểm còn lại vẫn bắt được trường hợp chính.
  file: `pipeline/scripts/dien-tich-suy-ra-db.sh`
  severity: low
  Đề xuất: known-limits

- **Hình dạng 4 (không có đối chứng dương): phép so remaining với view ở HT64-AC-1/mot-dong đúng hiển nhiên 0 = 0 nên không bắt được chiều đỏ mà E1 hứa**
  Người dùng thấy gì: Một bài kiểm tra số dòng còn lại của bảng dải diện tích chạy trên dữ liệu trống nên không bắt được lỗi nếu số này ghi sai. Một bài kiểm tra khác vẫn bắt được gián tiếp.
  Căn cứ: Người dùng không thấy ảnh hưởng, lỗi nếu có vẫn bị bài kiểm tra khác bắt, nên chấp nhận và ghi lại.
  file: `pipeline/tests/dien-tich-suy-ra-so.itest.mjs`
  severity: medium
  Đề xuất: known-limits

- **Hình dạng 5 (tuyên phủ cả lớp nhưng chỉ có danh sách viết tay), kèm hình dạng 3: HT64-AC-8/cau-dem nói «mang đủ vế VISIBLE» mà chỉ so các chuỗi con chép tay**
  Người dùng thấy gì: Nếu sau này cổng thêm một điều kiện lọc mới, bài kiểm tra có thể không báo, khiến số đếm tin thuê lệch với số hiện trên màn mà không ai hay.
  Căn cứ: Chưa gây sai số nào hôm nay; rủi ro chỉ xuất hiện khi cổng đổi, và người dùng chỉ thấy số đếm vận hành lệch chứ không mất dữ liệu.
  file: `pipeline/scripts/dien-tich-suy-ra-db.test.mjs`
  severity: medium
  Đề xuất: known-limits

- **Hình dạng 4 (assert âm tính đúng theo cấu trúc): chiều đỏ «bỏ vế dải → có dải = 0» của dem-man luôn ra 0 bất kể dữ liệu**
  Người dùng thấy gì: Phép thử «bỏ vế dải thì số tin có dải về 0» luôn đạt, nên không chứng minh được gì thêm. Số tin người dùng thấy không bị ảnh hưởng.
  Căn cứ: Chỉ làm một phép tự kiểm kém tác dụng, không sai số liệu, và phép kiểm còn lại vẫn đo được vai trò của vế dải.
  file: `pipeline/scripts/dien-tich-suy-ra-db.sh`
  severity: low
  Đề xuất: known-limits

⚠ Cụm ngoài vùng phủ: 2/6 lỗi rơi vào file không bộ đo nào phủ (_acceptance/sync-khong-ket-vi-dai/evals.yaml, pipeline/scripts/dien-tich-suy-ra-db.test.mjs) — dừng và quyết: mở rộng hợp đồng hay rút phạm vi.
