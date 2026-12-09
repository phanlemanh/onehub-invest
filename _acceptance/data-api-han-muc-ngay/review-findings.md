# Review findings: data-api-han-muc-ngay (round 2)

Soát mã ngữ cảnh mới trên d998784e8 (tác tử riêng, chỉ đọc hợp đồng, evals, thiết kế, `probes/pha.mjs`, diff mã PB15 và diff từ vòng 1;
đối chiếu mã thư viện `hono` 4.13, `pg-pool` 3.14 đã cài; không chạy test chạm DB). Không có lỗi mã nào làm hành vi trái câu AC; không
có mục high. Các điểm của vòng 1 đã sửa: ô `bo-khoa-khach` bỏ `pg_sleep`; chờ khoá có trần 2 giây; CORS khai `exposeHeaders`; 404, 410
đếm đúng bảng thiết kế. Đã soát và thấy ổn: 429 trả trước handler và không ghi; Retry-After cùng mốc giờ với ngày; header gắn cả cho
404, 410, 500; ranh ngày giờ VN không phụ thuộc múi giờ phiên DB; 503 không mang chữ lỗi của pg; client hỏng không quay lại pool; tám ô
phá cấy đúng chỗ; không chèn SQL; khoá tư vấn 64 bit không đụng không gian khoá của pipeline.

## Trong hợp đồng

Bốn mục dưới mức thấp — phép đo hẹp hơn chữ AC hay chữ AC đọc được hai cách, hành vi hiện tại đúng với thiết kế — nên không làm vòng
này REJECT.

- **Lời gọi 403 (khoá hợp lệ thiếu lớp) và 503 không mang header hạn mức; test không đo (AC-2)** — chữ «mọi phản hồi của lời gọi có
  khoá hợp lệ» đọc được hai cách; dãy Remaining 4…0 của AC-2 và thiết kế §2.3 chỉ nói lời gọi tới bước đếm. Nếu ý định là cả 403 thì
  nâng lên medium.
  file: `data-api/src/app.ts` (dòng 39-40), `data-api/src/middleware/quota.ts` (dòng 77-79), `data-api/test/han-muc.test.ts` (dòng 118-123) · severity: low
- **Ô «401 không tăng calls» không thể đỏ (AC-2)** — lời gọi 401 dùng khoá ngẫu nhiên chưa có trong DB, phép đọc trước/sau nhìn một
  khoá khác; 401 về cấu trúc trả trước bước đếm.
  file: `data-api/test/han-muc.test.ts` (dòng 120, 123) · severity: low
- **AC-3 đếm «qua» là mọi mã khác 429 (AC-3)** — điều kiện `calls = 10` bù cho 503 của bước đếm, còn lọt ca handler trả 500.
  file: `data-api/test/han-muc.test.ts` (dòng 148, 166) · severity: low
- **Một dòng thông điệp ghim AC-4 lệch khuôn (AC-4)** — tiền tố «PB15 ngày sai» vẫn khớp nên ô `gio-utc` không bị ảnh hưởng.
  file: `data-api/test/han-muc.test.ts` (dòng 212) · severity: low

## Ngoài hợp đồng — người quyết ở Gate 2

Các lỗi dưới đây nằm ngoài phạm vi đã duyệt ở Cổng Phạm vi và CHƯA qua bác bỏ đối kháng — người quyết, máy không sửa và không chấm thứ máy không được sửa.

- **Một khách gọi dồn chiếm hết kết nối của bản chạy**
  Người dùng thấy gì: Khi một khách gửi nhiều lời gọi cùng lúc, kể cả lời gọi đã vượt trần, khách khác trên cùng bản chạy phải chờ lâu hoặc nhận 503.
  Căn cứ: `quota.ts:52-56` lấy kết nối rồi mới chờ khoá khách (tối đa 2 s mỗi lời gọi); `db/client.ts:14-18` pool 5, không có `connectionTimeoutMillis` nên hàng chờ pool không có trần; lời gọi 429 cũng tốn một giao dịch. Sổ quyết định đã ghi nhận một phần.
  file: `data-api/src/middleware/quota.ts`
  severity: medium
  Đề xuất: known-limits

- **Thông lượng mỗi khách bị xếp hàng tuần tự; gọi song song nhiều thì nhận 503 dù còn hạn mức**
  Người dùng thấy gì: Đối tác bắn 50–100 lời gọi cùng lúc qua nhiều bản chạy thì một phần nhận 503 «Usage counter is unavailable» dù còn lượt.
  Căn cứ: `quota.ts:55-56` — mỗi giao dịch đếm gồm bốn lượt khứ hồi trong lúc giữ khoá của khách; chờ quá 2000 ms thì 503. Ước lượng trên giấy, chưa đo; tuỳ độ trễ DB cloud thật.
  file: `data-api/src/middleware/quota.ts`
  severity: medium
  Đề xuất: known-limits

- **503 do chờ khoá dùng chung mã và thông điệp với «kho đếm hỏng», và không ghi log**
  Người dùng thấy gì: Khách bị nghẽn tạm thời nhận «counter unavailable» không kèm Retry-After; vận hành không phân biệt được bảng hỏng, DB không tới hay chờ khoá.
  Căn cứ: `quota.ts:77-79` nuốt lỗi, không ghi log; các lỗi khác của data-api đều ghi qua `error-handler.ts:9`.
  file: `data-api/src/middleware/quota.ts`
  severity: low
  Đề xuất: new-contract

- **Đúng đắn của trần dựa ngầm vào mức cô lập READ COMMITTED**
  Người dùng thấy gì: Hôm nay không thấy gì; nếu DB hay role đặt mặc định repeatable read, khách nhiều khoá có thể vượt trần hoặc nhận 503.
  Căn cứ: `quota.ts:55` — `BEGIN` không nêu mức cô lập.
  file: `data-api/src/middleware/quota.ts`
  severity: low
  Đề xuất: wont-fix

- **DB treo (không từ chối) làm lời gọi treo thay vì 503**
  Người dùng thấy gì: Lúc mạng tới DB treo, lời gọi có khoá treo tới hạn của hàm thay vì nhận 503 ngay.
  Căn cứ: `db/client.ts:14-18` không có `connectionTimeoutMillis`, `statement_timeout`; AC-5 (b) chỉ đo cổng từ chối. Cùng giới hạn đường tra khoá của PB14.
  file: `data-api/src/db/client.ts`
  severity: low
  Đề xuất: known-limits

- **Test chạy bằng chủ bảng, chưa đo bằng role đăng nhập riêng của data-api**
  Người dùng thấy gì: Hôm nay không thấy gì; rủi ro chỉ lộ khi đổi role đăng nhập của data-api (hàng AH2).
  Căn cứ: đọc `141_khach_api.sql` dòng 107-129 thấy role có đủ quyền và policy cần; chưa đo bằng chạy.
  file: `db/migrations/141_khach_api.sql`
  severity: low
  Đề xuất: known-limits
