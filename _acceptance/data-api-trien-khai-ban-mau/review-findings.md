# Review findings: data-api-trien-khai-ban-mau (round 1)

## Trong hợp đồng

- **Guide step 6 runs `cd data-api`, then the next commands use repo-root-relative paths**
  AC: AC-7
  file: `docs/ops/ban-mau-data-api.md:140`
  severity: low
  detail: Step 6 tells the operator to run `cd data-api && npm run khoa:tao -- … --thu`. The next block, in the same terminal session, runs `bash data-api/scripts/kiem-ban-mau.sh "$VNRE_SANDBOX_URL"` and `node data-api/scripts/kiem-db-ban-mau.mjs`. The shell is now inside data-api/, so these resolve to data-api/data-api/scripts/... and fail with 'No such file' / MODULE_NOT_FOUND. This is the AC-8 measurement step. The failure is not silent, but the steps as written do not run in order. Fix: use `(cd data-api && npm run khoa:tao …)` or `npm --prefix data-api run khoa:tao …`, or add `cd ..` before the check block. The huong-dan.mjs probe only checks that each path exists from the repo root, so it cannot catch this.
  source: bugs
  rationale: AC-7 đòi hướng dẫn đủ bước và dễ làm theo; các bước 6 viết như hiện tại không chạy được theo thứ tự nên làm hỏng tiêu chí này.

## Ngoài hợp đồng — người quyết ở Gate 2

Các lỗi dưới đây nằm ngoài phạm vi đã duyệt ở Cổng Phạm vi và CHƯA qua bác bỏ đối kháng — người quyết, máy không sửa và không chấm thứ máy không được sửa.

- **kiem-db-ban-mau.mjs (and dung-db-ban-mau.mjs) silently exit 0 when run through a symlinked path, so the DB check can pass without running**
  Người dùng thấy gì: Nếu người vận hành chạy lệnh soát DB mẫu qua đường dẫn tắt (ví dụ ~/dev/one-invest), lệnh im lặng báo thành công mà không soát gì. Họ có thể tưởng DB mẫu đã được kiểm khi thực tế chưa.
  Căn cứ: Chỉ xảy ra khi chạy qua đường tắt, người dùng tự tránh được bằng cách chạy từ đường dẫn thật; sửa sau rẻ nhưng hậu quả là báo xanh giả nên nên ghi rõ hạn chế.
  file: `data-api/scripts/kiem-db-ban-mau.mjs`
  severity: medium
  Đề xuất: known-limits

- **Hình dạng 3 (assert chuỗi có mặt thay cho quan hệ): ô /v1/markets của AC-5 chỉ được đếm dòng «ĐẠT», quan hệ «mọi mã thuộc thi_truong, data không rỗng» không có ca đỏ nào**
  Người dùng thấy gì: Bộ kiểm bản mẫu chưa được thử là sẽ báo đỏ khi danh sách thị trường trống hoặc có mã lạ. Nếu lệnh kiểm có lỗi ở chỗ này, nó vẫn có thể báo đạt sai.
  Căn cứ: Chỉ là độ chắc của phép thử, không làm sai bản mẫu cho khách; bổ sung sau rẻ và không ảnh hưởng người dùng cuối.
  file: `data-api/test/ban-mau.test.ts`
  severity: medium
  Đề xuất: known-limits

- **Hình dạng 4 (âm tính một mình): rào «không lộ chuỗi kết nối, máy chủ» của AC-1 chỉ có đối chứng đỏ cho mật khẩu; máy chủ không được đặt cho phân biệt được**
  Người dùng thấy gì: Phép thử chống lộ thông tin kết nối mới chứng minh được cho mật khẩu, chưa chứng minh cho tên máy chủ. Nếu lệnh dựng in tên máy chủ ra, phép thử có thể không bắt được.
  Căn cứ: Tên máy chủ lộ ra là rủi ro nhẹ so với mật khẩu và chỉ ở đầu ra của người vận hành; củng cố phép thử sau rẻ.
  file: `data-api/test/ban-mau.test.ts`
  severity: medium
  Đề xuất: known-limits

- **Hình dạng 4 (đối chứng dương không khớp điều đo): bộ đếm câu dữ liệu của AC-6 đối chứng bằng tổng ba đường, còn chiều âm khẳng định 0 cho từng đường**
  Người dùng thấy gì: Phép thử xác nhận bản mẫu không chạm dữ liệu thật chưa chứng minh bộ đếm thấy được truy vấn của từng đường dữ liệu riêng lẻ. Có thể có đường không được giám sát mà phép thử vẫn xanh.
  Căn cứ: Bản mẫu vẫn bị chặn bằng rào riêng nên rủi ro thực thấp; chỉ là phép đo thiếu chặt, sửa sau rẻ.
  file: `data-api/test/ban-mau.test.ts`
  severity: low
  Đề xuất: known-limits

- **Hình dạng 1 (đo dụng cụ thay vì đầu ra): AC-3 «lệnh soát chỉ đọc» đo hàm moKetNoiChiDoc gọi trực tiếp, không đo phiên của lệnh kiem-db-ban-mau.mjs**
  Người dùng thấy gì: Phép thử chỉ chứng minh hàm mở kết nối chỉ đọc hoạt động, chưa chứng minh lệnh soát DB mẫu thật sự dùng kết nối đó. Nếu sau này lệnh đổi cách kết nối, phép thử vẫn xanh trong khi lệnh có thể ghi vào DB.
  Căn cứ: Hiện lệnh vẫn dùng kết nối chỉ đọc nên chưa có hại; chỉ là lưới an toàn thiếu chặt, bổ sung sau rẻ.
  file: `data-api/test/ban-mau.test.ts`
  severity: low
  Đề xuất: known-limits

Cụm ngoài vùng phủ: cluster: n-a (không đo được — không eval nào khai paths, hoặc dưới ngưỡng cụm).
