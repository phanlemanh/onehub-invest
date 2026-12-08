## Trong hợp đồng

(không có finding nào)

## Ngoài hợp đồng — người quyết ở Gate 2

Các lỗi dưới đây nằm ngoài phạm vi đã duyệt ở Cổng Phạm vi và CHƯA qua bác bỏ đối kháng — người quyết, máy không sửa và không chấm thứ máy không được sửa.

- **Mục Vercel trong README chỉ bảo đặt DATABASE_URL, bỏ sót LISTING_KEY_SECRET mà README ghi là bắt buộc trên Vercel**
  Người dùng thấy gì: Người làm theo hướng dẫn Vercel trong tài liệu công khai sẽ có bản chạy mà tin thuê ngắn hạn báo lỗi chưa cấu hình. Các phần khác vẫn dùng bình thường.
  Căn cứ: Hậu quả nhẹ, chỉ ảnh hưởng người tự triển khai theo tài liệu, không mất hay lộ dữ liệu, và bổ sung một dòng tài liệu sau này rất rẻ.
  file: `data-api/README.md`
  severity: medium
  Đề xuất: known-limits

- **Chú thích đầu kiem-vercel-build.mjs ghi «Three cells», trong khi tệp liệt kê năm ô và chạy tám ô**
  Người dùng thấy gì: Phần mô tả đầu công cụ kiểm dựng ghi số bước kiểm cũ, người đọc có thể hiểu sai công cụ kiểm bao nhiêu thứ. Người dùng cuối không bị ảnh hưởng.
  Căn cứ: Chỉ là chữ mô tả lệch, không ảnh hưởng chức năng hay dữ liệu, và sửa lúc nào cũng rẻ.
  file: `data-api/scripts/kiem-vercel-build.mjs`
  severity: low
  Đề xuất: known-limits

- **Đã bỏ khối functions nhưng vẫn để api/[...route].ts: Vercel dựng ra hai hàm, README ghi một, và thước không bắt được**
  Người dùng thấy gì: Bản triển khai có thêm một lối vào cũ ngoài lối vào chính, khác với điều tài liệu mô tả. Hiện các yêu cầu qua lối này vẫn bị từ chối đúng cách nên người dùng chưa thấy gì khác.
  Căn cứ: Ảnh hưởng hiện tại nhỏ, không lộ dữ liệu, nhưng dọn lối vào cũ đòi đụng thư mục đã loại khỏi phạm vi nên nên ghi lại và xử lý sau.
  file: `data-api/vercel.json`
  severity: low
  Đề xuất: known-limits

- **Ô do-mo soát /health không có tác dụng: /ĐẠT \/health/ khớp cả «KHÔNG ĐẠT /health»**
  Người dùng thấy gì: Phép thử chế độ xác thực mở kiểm lỏng hơn mô tả: nếu cả trang sức khoẻ lẫn danh sách thị trường cùng hỏng thì vẫn báo đạt. Chỉ ảnh hưởng độ tin cậy của công cụ kiểm nội bộ.
  Căn cứ: Không ảnh hưởng người dùng cuối, dữ liệu an toàn, chỉ làm một phép thử đối chứng yếu đi và sửa sau rất rẻ.
  file: `data-api/scripts/kiem-vercel-build.mjs`
  severity: low
  Đề xuất: known-limits

- **Hình dạng 4 (khẳng định âm một mình): ô do-framework coi MỌI lần vercel build đỏ là ĐẠT, không ghim thông điệp**
  Người dùng thấy gì: Phép thử bỏ ghim framework có thể báo đạt dù bộ dựng hỏng vì lý do khác. Người dùng cuối không bị ảnh hưởng, chỉ làm công cụ kiểm kém chắc.
  Căn cứ: Rủi ro chỉ là báo xanh nhầm ở công cụ kiểm nội bộ, không mất dữ liệu, tự phát hiện được khi các ô khác đỏ, và sửa sau rẻ.
  file: `data-api/scripts/kiem-vercel-build.mjs`
  severity: medium
  Đề xuất: known-limits

- **Hình dạng 4 (đối chứng dương rỗng): ô do-mo có điều kiện /ĐẠT \/health/ nhưng điều kiện này khớp luôn dòng «KHÔNG ĐẠT /health»**
  Người dùng thấy gì: Phép thử chế độ mở không chứng minh được chỗ đỏ do xác thực mở chứ không phải do hàm hỏng chung. Chỉ làm công cụ kiểm nội bộ kém chặt.
  Căn cứ: Không chạm người dùng cuối hay dữ liệu, trùng với một lỗi tương tự, và sửa sau rẻ.
  file: `data-api/scripts/kiem-vercel-build.mjs`
  severity: medium
  Đề xuất: known-limits

Cụm ngoài vùng phủ: cluster: n-a (không đo được — không eval nào khai paths, hoặc dưới ngưỡng cụm).
