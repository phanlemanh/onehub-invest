# Bản phạm vi — Cổng nhà phát triển cho data-api ở vnre.io (12/12/2026)

Lời Mạnh (gõ ở phiên hướng dẫn API cho đối tác, giờ UTC): 00:10:45Z «dùng vnre.io cho API»; 00:15:58Z «Theo khuyến nghị» cho ba
câu — mặt tài liệu tĩnh thứ ba ở `vnre.io/docs`; giai đoạn 1 chỉ owner cấp khoá, thêm `/v1/me`; khoá thử trên dữ liệu mẫu trước
khoá dữ liệu thật. Nội dung đủ ở ROADMAP §3 mục 76.

Mã do phiên kế hoạch cấp 12/12, tiếp sau PB23 (PB24–PB26 đã dùng ở PR #699 đã đóng, không dùng lại). Đợt 1 chín trang chia hai
hàng theo cỡ: bốn trang vào việc (PB29), năm trang tham chiếu và chính sách (PB30).

Việc vận hành (đặt `PUBLIC_URL` trên Vercel, triển khai, chọn nơi chạy bản mẫu, cấp khoá thật, `/sync-public`, kiểm DNS) không
vào bản này, mà liệt ở «Ra khỏi kho» của PR cắt lượt.

<!-- <<<PHAM-VI-MA -->
```
dot: cong-nha-phat-trien-1212
dang: chuoi
nguon: onehub-invest-tri-thuc:wiki/dot/cong-nha-phat-trien-1212.md#38c3958ffeb40cf1f092ddae506b99e5502147d2

- `PB27` — /openapi.json in servers là địa chỉ công khai đọc từ PUBLIC_URL, không phải localhost — xong khi: đặt PUBLIC_URL thì servers là đúng địa chỉ ấy; không đặt ở môi trường không phải dev thì không in localhost
- `PB28` — đường /v1/me: khách gọi bằng khoá của mình, nhận lớp, hạn mức, lượt dùng hôm nay, hạn khoá — xong khi: số trả về khớp thoả thuận và api_usage_daily của chính khách; không lộ khoá hay dữ liệu khách khác
- `PB29` — khung tài liệu tĩnh ở /docs trong data-api và bốn trang vào việc: Tổng quan, Bắt đầu nhanh, Xác thực, Tra cứu API sinh từ /openapi.json — xong khi: một lập trình viên đi theo Bắt đầu nhanh gọi được lời gọi đầu tiên; trang tra cứu khớp /openapi.json
- `PB30` — năm trang tham chiếu và chính sách: Lớp dữ liệu và hạn mức, Mã lỗi, Nhật ký thay đổi và phiên bản, Điều khoản và chính sách dữ liệu, Trạng thái — xong khi: mỗi mã lỗi data-api trả có trên trang Mã lỗi; trang Lớp đọc bảng lớp của mã
- `PB31` — khoá thử chỉ gọi được bản chạy trên dữ liệu mẫu; khoá dữ liệu thật không gọi được bản mẫu — xong khi: hai chiều chéo đều bị chặn, có ca chiều đỏ
- `PB32` — cấp khoá thử từ trang Khách API trên Ops — chờ chốt nơi chạy bản mẫu
- `PB33` — bảng điều khiển có đăng nhập cho khách (Khoá của tôi, Lượt dùng, Gói và thoả thuận) — giai đoạn 2
- `PB34` — đợt 3 của cổng nhà phát triển: thử gọi trên trang, SDK, báo tin đổi và rút, thanh toán
- `PB36` — đổi tên thành VNRE Data API ở mọi chỗ khách đọc, tiền tố khoá vnre_live_ / vnre_test_ thay ohk_, đường đẩy trỏ kho vnre-data-api — xong khi: /docs, /openapi.json, README không còn «onehub» hay «ohk_», khoá mới đúng khuôn, khoá ohk_ bị từ chối (lời Mạnh 13/12)
- `PB37` — đổi không gian tên mã nhà urn:onehub:upi: sang không gian tên của VNRE trên mọi toà, trước khi cấp khoá thật đầu tiên — xong khi: /v1/properties, README, DB máy thu và cloud không còn urn:onehub:upi:, có sao lưu và cách lùi (Hỏi-1 của PB36, Mạnh duyệt 13/12)
- `PB38` — triển khai bản mẫu data-api trên project Vercel riêng + DB Postgres riêng (schema.sql + seed.sql, DATA_API_ENVIRONMENT=test), ví dụ sandbox.vnre.io — xong khi: khoá vnre_test_ gọi được bản mẫu, khoá thật bị từ chối, không đường nào tới dữ liệu thật (Hỏi-1 của PB31, Mạnh chốt 13/12 09:55Z)
```
<!-- PHAM-VI-MA>>> -->
