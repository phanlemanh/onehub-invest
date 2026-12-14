## Trong hợp đồng

- **Hình dạng 2 (fixture viết tay đúng khuôn bên đọc): nửa xanh của E4 chỉ đọc lại mã nhà do chính test viết theo khuôn RE_MOI**
  AC: AC-4
  file: `data-api/test/khong-gian-upi.test.ts:42`
  severity: medium
  source: measurement
  detail: AC-4/E4 hứa «mọi universalPropertyId của GET /v1/properties (mọi trang) … khớp khuôn mới trên DB của lượt dựng từ data-api/db/schema.sql + seed.sql». Lệnh thật `pb37_api` chạy `db/db-thu.sh … --chay-trong`. Lệnh này dựng DB trống từ migration, không nạp schema.sql hay seed.sql. Trên DB đó, test tự chèn toà bằng `upiMoi = (k) => `${MOI}1:VN:VN-HN:${k}`` (dòng 42), ở dòng 56 và dòng 59-60. Mã nhà vì thế không đến từ bên viết thật: không qua `upiToa` của pipeline, không qua dữ liệu migration 172 đổi, không qua seed.sql. Ngay sau đó `diTron()` lọc `?project=${duAnId}` (dòng 108), nên chỉ đi qua đúng hai toà vừa cấy. Dòng 144 còn ghim danh sách bằng đúng `[upiMoi(T1), upiMoi(T2)]`. Route chỉ trả lại cột `upi`, nên phép `RE_MOI.test` ở dòng 88 xanh theo cách dựng: chuỗi viết tay theo khuôn mới được đọc lại và so với chính khuôn đó. Phép đo không cho biết dữ liệu thật hay dữ liệu mẫu ra khuôn mới. Phần seed.sql chỉ được soát bằng regex trên chữ của tệp (dòng 163-166), không được phục vụ qua route nào. Chiều đỏ ở dòng 180-205 chỉ chứng minh bộ quét bắt được mã cũ. Nó không bù cho việc chiều xanh không đo đầu ra của bên viết thật.
  rationale: AC-4 đòi đo mọi mã nhà trả về từ lược đồ schema.sql cộng seed.sql, mà phép đo xanh lại chỉ đọc mã do chính test tự chèn nên không chứng minh được điều AC-4 hứa.

## Ngoài hợp đồng — người quyết ở Gate 2

Các lỗi dưới đây nằm ngoài phạm vi đã duyệt ở Cổng Phạm vi và CHƯA qua bác bỏ đối kháng — người quyết, máy không sửa và không chấm thứ máy không được sửa.

- **sync-public.sh dựng ảnh chụp data-api từ HEAD thay vì main như bản cũ**
  Người dùng thấy gì: Nếu ai chạy lệnh đẩy ra kho công khai từ một nhánh đang làm dở, mã chưa gộp và chưa ký có thể lên thẳng kho công khai của API. Lời ghi phiên bản trong lần đẩy cũng có thể lệch với nội dung thật nếu còn sửa chưa lưu.
  Căn cứ: Chỉ xảy ra khi người chạy đẩy sai chỗ, lệnh này vốn do người gọi tay và có hỏi quyền trước; hậu quả là lộ mã chưa duyệt, nhưng sửa lại được bằng một lượt đẩy đúng và không đụng dữ liệu người dùng.
  file: `tools/sync-public.sh`
  severity: low
  Đề xuất: known-limits

Cụm ngoài vùng phủ: cluster: n-a (không đo được — không eval nào khai paths, hoặc dưới ngưỡng cụm).

